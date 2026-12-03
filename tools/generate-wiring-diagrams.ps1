param(
  [string]$InputJson = (Join-Path $PSScriptRoot 'wiring-diagrams.json'),
  [string]$OutputDir = (Join-Path $PSScriptRoot '..\client\src\static\wiring-diagrams')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$data = Get-Content -LiteralPath $InputJson -Raw | ConvertFrom-Json
$scale = 2.25
$fontFamily = [System.Drawing.FontFamily]::new('Microsoft YaHei')
$colors = @{
  L = [System.Drawing.Color]::FromArgb(220, 62, 62); N = [System.Drawing.Color]::FromArgb(43, 111, 211)
  PE = [System.Drawing.Color]::FromArgb(39, 153, 103); SIG = [System.Drawing.Color]::FromArgb(224, 157, 33)
  L1 = [System.Drawing.Color]::FromArgb(225, 177, 30); L2 = [System.Drawing.Color]::FromArgb(38, 151, 88)
  L3 = [System.Drawing.Color]::FromArgb(219, 62, 62)
}

function New-Pen($color, [float]$width) { return [System.Drawing.Pen]::new($color, $width) }
function Draw-Text($g, [string]$text, [float]$x, [float]$y, [float]$size, $color, [bool]$bold = $false) {
  if ([string]::IsNullOrWhiteSpace($text)) { return }
  $style = if ($bold) { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }
  $font = [System.Drawing.Font]::new($fontFamily, $size, $style, [System.Drawing.GraphicsUnit]::Pixel)
  $brush = [System.Drawing.SolidBrush]::new($color)
  $g.DrawString($text, $font, $brush, $x, $y)
  $brush.Dispose(); $font.Dispose()
}
function Get-Point($t, [float]$top) { return @{ X = [float]$t.x * $scale; Y = [float]$t.y * $scale + $top } }
function Test-Hit($a, $b, $obstacles) {
  if ($a.X -ne $b.X -and $a.Y -ne $b.Y) { return $true }
  foreach ($o in $obstacles) {
    if ($a.X -eq $b.X) {
      $x = $a.X; $lo = [Math]::Min($a.Y, $b.Y); $hi = [Math]::Max($a.Y, $b.Y)
      if ($x -gt $o.L -and $x -lt $o.R -and $hi -gt $o.T -and $lo -lt $o.B) { return $true }
    } else {
      $y = $a.Y; $lo = [Math]::Min($a.X, $b.X); $hi = [Math]::Max($a.X, $b.X)
      if ($y -gt $o.T -and $y -lt $o.B -and $hi -gt $o.L -and $lo -lt $o.R) { return $true }
    }
  }
  return $false
}
function Get-Route($start, $end, $obstacles, $maxX, $maxY, $occupied) {
  $xs = [System.Collections.Generic.List[float]]::new(); $ys = [System.Collections.Generic.List[float]]::new()
  $xs.Add(24); $xs.Add($maxX - 24); $xs.Add(($start.X + $end.X) / 2)
  $ys.Add(24); $ys.Add($maxY - 24); $ys.Add(($start.Y + $end.Y) / 2)
  foreach ($o in $obstacles) { $xs.Add($o.L - 24); $xs.Add($o.R + 24); $ys.Add($o.T - 24); $ys.Add($o.B + 24) }
  $candidates = [System.Collections.Generic.List[object]]::new()
  $candidates.Add(@($start, @{X=$end.X;Y=$start.Y}, $end))
  $candidates.Add(@($start, @{X=$start.X;Y=$end.Y}, $end))
  foreach ($x in $xs) { $candidates.Add(@($start, @{X=$x;Y=$start.Y}, @{X=$x;Y=$end.Y}, $end)) }
  foreach ($y in $ys) { $candidates.Add(@($start, @{X=$start.X;Y=$y}, @{X=$end.X;Y=$y}, $end)) }
  $best = $null; $bestScore = [double]::PositiveInfinity
  foreach ($points in $candidates) {
    $clean = [System.Collections.Generic.List[object]]::new()
    foreach ($p in $points) { if ($clean.Count -eq 0 -or $clean[$clean.Count-1].X -ne $p.X -or $clean[$clean.Count-1].Y -ne $p.Y) { $clean.Add($p) } }
    if ($clean.Count -lt 2) { continue }
    $bad = $false; $length = 0.0; $turns = 0
    for ($i = 1; $i -lt $clean.Count; $i++) {
      $a=$clean[$i-1]; $b=$clean[$i]
      if (Test-Hit $a $b $obstacles) { $bad = $true; break }
      $length += [Math]::Abs($b.X-$a.X) + [Math]::Abs($b.Y-$a.Y)
      if ($i -gt 1) { $turns++ }
      foreach ($old in $occupied) { if (Test-Hit $a $b @($old)) { $length += 500 } }
    }
    if ($bad) { continue }
    $score = $length + $turns * 60
    if ($score -lt $bestScore) { $bestScore=$score; $best=@($clean.ToArray()) }
  }
  if (-not $best) { return @($start, @{X=$end.X;Y=$start.Y}, $end) }
  return $best
}

foreach ($scheme in $data.data) {
  $maxX = 0.0; $maxY = 0.0
  foreach ($b in $scheme.blocks) { $maxX=[Math]::Max($maxX, [double]$b.x + [double]$b.w); $maxY=[Math]::Max($maxY, [double]$b.y + [double]$b.h) }
  $left = 72.0; $top = 190.0; $bottom = 125.0
  $width = [Math]::Max(960, [int]([Math]::Ceiling($maxX*$scale + $left*2)))
  $height = [Math]::Max(850, [int]([Math]::Ceiling($maxY*$scale + $top + $bottom)))
  $bmp = [System.Drawing.Bitmap]::new($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::White)
  $ink = [System.Drawing.Color]::FromArgb(39, 56, 68)
  $muted = [System.Drawing.Color]::FromArgb(112, 128, 140)
  Draw-Text $g $scheme.title 62 35 34 $ink $true
  Draw-Text $g '接线图 · 原理与端子位置示意' 64 83 21 $muted $false
  $frame = [System.Drawing.Rectangle]::new(38, 130, $width-76, $height-175)
  $framePen = New-Pen ([System.Drawing.Color]::FromArgb(226, 233, 237)) 2
  $g.DrawRectangle($framePen, $frame); $framePen.Dispose()

  $blockByIndex = @{}
  for ($i=0; $i -lt $scheme.blocks.Count; $i++) { $blockByIndex[[string]$i] = $scheme.blocks[$i] }
  $termById = @{}
  foreach ($t in $scheme.terms) { $termById[[string]$t.id] = $t }
  $obstacles = [System.Collections.Generic.List[object]]::new()
  foreach ($i in 0..($scheme.blocks.Count-1)) {
    $b=$scheme.blocks[$i]
    if ($b.kind -eq 'source' -or $b.kind -eq 'gsource') { continue }
    $obstacles.Add(@{L=([double]$b.x-10)*$scale;T=([double]$b.y-10)*$scale+$top;R=([double]$b.x+[double]$b.w+10)*$scale;B=([double]$b.y+[double]$b.h+10)*$scale+$top;Index=$i})
  }
  $occupied = [System.Collections.Generic.List[object]]::new()
  foreach ($r in $scheme.refs) {
    $fromId="$( $r.from.b )-$($r.from.t)"; $toId="$( $r.to.b )-$($r.to.t)"
    if (-not $termById.ContainsKey($fromId) -or -not $termById.ContainsKey($toId)) { continue }
    $a=$termById[$fromId]; $b=$termById[$toId]
    $pa=Get-Point $a $top; $pb=Get-Point $b $top
    $ba=$blockByIndex[[string]$r.from.b]; $bb=$blockByIndex[[string]$r.to.b]
    $exitA=@{X=$pa.X;Y=$pa.Y}; $exitB=@{X=$pb.X;Y=$pb.Y}
    if ($a.side -eq 'l') { $exitA.X=([double]$ba.x-22)*$scale }
    elseif ($a.side -eq 'r') { $exitA.X=([double]$ba.x+[double]$ba.w+22)*$scale }
    else { if (($a.y-$ba.y) -lt ($ba.h/2)) {$exitA.Y=([double]$ba.y-22)*$scale+$top} else {$exitA.Y=([double]$ba.y+[double]$ba.h+22)*$scale+$top} }
    if ($b.side -eq 'l') { $exitB.X=([double]$bb.x-22)*$scale }
    elseif ($b.side -eq 'r') { $exitB.X=([double]$bb.x+[double]$bb.w+22)*$scale }
    else { if (($b.y-$bb.y) -lt ($bb.h/2)) {$exitB.Y=([double]$bb.y-22)*$scale+$top} else {$exitB.Y=([double]$bb.y+[double]$bb.h+22)*$scale+$top} }
    $routeObstacles=@($obstacles | Where-Object { $_.Index -ne $r.from.b -and $_.Index -ne $r.to.b })
    $path=Get-Route $exitA $exitB $routeObstacles ($width-$left) ($height-$top-$bottom) $occupied
    $pathPoints=[System.Collections.Generic.List[object]]::new(); $pathPoints.Add($pa); $pathPoints.Add($exitA); foreach ($p in $path) {$pathPoints.Add($p)}; $pathPoints.Add($exitB); $pathPoints.Add($pb)
    $color=$colors[[string]$r.color]; if (-not $color) {$color=$colors.SIG}
    $pen=New-Pen $color 7; $pen.StartCap=[System.Drawing.Drawing2D.LineCap]::Round; $pen.EndCap=[System.Drawing.Drawing2D.LineCap]::Round
    for ($p=1; $p -lt $pathPoints.Count; $p++) { $a0=$pathPoints[$p-1];$b0=$pathPoints[$p];if ($a0.X -eq $b0.X -or $a0.Y -eq $b0.Y) {$g.DrawLine($pen,[float]$a0.X,[float]$a0.Y,[float]$b0.X,[float]$b0.Y)} }
    $pen.Dispose()
    $occupied.Add(@{L=[Math]::Min($exitA.X,$exitB.X);R=[Math]::Max($exitA.X,$exitB.X);T=[Math]::Min($exitA.Y,$exitB.Y);B=[Math]::Max($exitA.Y,$exitB.Y)})
  }

  foreach ($b in $scheme.blocks) {
    if ($b.kind -eq 'source' -or $b.kind -eq 'gsource') { continue }
    $x=[float]$b.x*$scale; $y=[float]$b.y*$scale+$top; $w=[float]$b.w*$scale; $h=[float]$b.h*$scale
    $rect=[System.Drawing.RectangleF]::new($x,$y,$w,$h)
    $pen=New-Pen ([System.Drawing.Color]::FromArgb(173,190,201)) 3
    $fill=[System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(250,252,253))
    if ($b.kind -eq 'lamp') {
      $d=[Math]::Min(94*$scale,[Math]::Min($w-12,$h-48));$lx=$x+($w-$d)/2;$ly=$y+($h-$d)/2-12
      $g.FillEllipse([System.Drawing.Brushes]::White,$lx,$ly,$d,$d);$g.DrawEllipse($pen,$lx,$ly,$d,$d)
      $cross=New-Pen $ink 3;$g.DrawLine($cross,$lx+$d*0.27,$ly+$d*0.27,$lx+$d*0.73,$ly+$d*0.73);$g.DrawLine($cross,$lx+$d*0.73,$ly+$d*0.27,$lx+$d*0.27,$ly+$d*0.73);$cross.Dispose()
      Draw-Text $g '灯泡' ($x+$w/2-22) ($ly+$d+5) 20 $ink $false
    } elseif ($b.kind -eq 'sw1' -or $b.kind -eq 'sw2' -or $b.kind -eq 'swmid' -or $b.kind -eq 'gdouble') {
      $g.FillRectangle($fill,$rect);$g.DrawRectangle($pen,$rect.X,$rect.Y,$rect.Width,$rect.Height)
      $cx=$x+$w/2;$cy=$y+$h/2-12;$radius=[Math]::Min(34*$scale,$w*.22)
      $g.DrawEllipse($pen,$cx-$radius,$cy-$radius,$radius*2,$radius*2)
      $lever=New-Pen ([System.Drawing.Color]::FromArgb(211,67,61)) 5;$g.DrawLine($lever,$cx,$cy+8,$cx+$radius*0.35,$cy-$radius*0.58);$lever.Dispose()
      $caption=[string]$b.label;if(-not $caption){$caption='开关'};Draw-Text $g $caption ($x+5) ($y+$h-34) 19 $ink $true
    } elseif ($b.kind -eq 'gstart' -or $b.kind -eq 'gstop') {
      $g.FillRectangle($fill,$rect);$g.DrawRectangle($pen,$rect.X,$rect.Y,$rect.Width,$rect.Height)
      $d=[Math]::Min($w*.55,$h*.55);$cx=$x+$w/2-$d/2;$cy=$y+$h/2-$d/2
      $buttonColor=if($b.kind -eq 'gstop'){[System.Drawing.Color]::FromArgb(216,74,74)}else{[System.Drawing.Color]::FromArgb(49,166,108)}
      $g.FillEllipse([System.Drawing.SolidBrush]::new($buttonColor),$cx,$cy,$d,$d);$g.DrawEllipse($pen,$cx,$cy,$d,$d)
      Draw-Text $g ([string]$b.label) ($x+4) ($y+$h-28) 18 $ink $true
    } else {
      $g.FillRectangle($fill,$rect);$g.DrawRectangle($pen,$rect.X,$rect.Y,$rect.Width,$rect.Height)
      $caption=[string]$b.label;if(-not $caption){$caption=[string]$b.kind}
      $size=if($caption.Length -gt 8){18}else{22};Draw-Text $g $caption ($x+8) ($y+$h/2-13) $size $ink $true
    }
    $fill.Dispose();$pen.Dispose()
  }

  foreach ($t in $scheme.terms) {
    $p=Get-Point $t $top; $c=$colors[[string]$t.color];if(-not $c){$c=$colors.SIG}
    $dot=[System.Drawing.SolidBrush]::new($c);$g.FillEllipse($dot,$p.X-9,$p.Y-9,18,18);$dot.Dispose()
    $g.DrawEllipse([System.Drawing.Pens]::White,$p.X-11,$p.Y-11,22,22)
    $tx=$p.X+13;$ty=$p.Y-17
    if($t.side -eq 'l'){$tx=$p.X-52;$ty=$p.Y-17}elseif($t.side -eq 'b'){$ty=$p.Y+8}
    $label=[string]$t.label;Draw-Text $g $label $tx $ty 18 $c $true
  }

  $legendY=$height-58;$legendX=70
  foreach($item in @(@('L','火线'),@('N','零线'),@('PE','地线'))){$c=$colors[$item[0]];$brush=[System.Drawing.SolidBrush]::new($c);$g.FillEllipse($brush,$legendX,$legendY,16,16);$brush.Dispose();Draw-Text $g "$($item[0])  $($item[1])" ($legendX+23) ($legendY-4) 18 $muted $false;$legendX+=145}
  $outPath=Join-Path $OutputDir ($scheme.id+'.png')
  $bmp.Save($outPath,[System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose();$bmp.Dispose()
}
Write-Output "Generated $($data.data.Count) high-resolution wiring images in $OutputDir"
