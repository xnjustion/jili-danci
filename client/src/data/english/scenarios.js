export const scenarios = [
  {
    id: 'wake', group: '早晨与通勤', title: '早上起床', icon: '🌅', color: '#e8a85c', subtitle: 'Morning routine',
    lines: [
      ['Good morning. Did you sleep well?', '早上好，睡得好吗？'],
      ['Not really. I woke up twice during the night.', '不太好，夜里醒了两次。'],
      ['It is already seven. Time to get up.', '已经七点了，该起床了。'],
      ['Just five more minutes, please.', '再让我睡五分钟吧。'],
      ['Come on, or you will miss the bus.', '快点，不然你赶不上公交了。'],
      ['All right, I am up. Let me wash my face first.', '好吧，我起来了，先洗把脸。'],
      ['Hurry up. Breakfast is on the table.', '快点，早饭在桌上了。']
    ],
    examples: [
      ['I usually set two alarms so I do not oversleep.', '我一般定两个闹钟，免得睡过头。'],
      ['My alarm did not go off this morning.', '我今天早上闹钟没响。'],
      ['I hit the snooze button three times.', '我按了三次贪睡键。'],
      ['I am not a morning person, but I try to get up early.', '我不是早起型的人，但尽量早起。']
    ]
  },
  {
    id: 'cook-breakfast', group: '早晨与通勤', title: '做早饭', icon: '🍳', color: '#e48962', subtitle: 'Making breakfast',
    lines: [
      ['What do you want for breakfast?', '你早饭想吃什么？'],
      ['I could go for some eggs and toast.', '我想吃点鸡蛋和吐司。'],
      ['Do we still have milk in the fridge?', '冰箱里还有牛奶吗？'],
      ['There is a little left. I will add it to the list.', '还剩一点，我加到购物清单里。'],
      ['Can you pass me the salt?', '能把盐递给我吗？'],
      ['Careful, the pan is hot.', '小心，锅很烫。'],
      ['Breakfast is ready. Sit down and eat.', '早饭好了，坐下吃吧。']
    ],
    examples: [
      ['I usually have a quick breakfast on weekdays.', '工作日我早饭一般吃得很简单。'],
      ['Could you flip the eggs over?', '你能把鸡蛋翻个面吗？'],
      ['The toast is a bit burnt.', '吐司有点烤焦了。'],
      ['I will wash the dishes if you dry them.', '你擦碗，我来洗。']
    ]
  },
  {
    id: 'buy-breakfast', group: '早晨与通勤', title: '买早餐', icon: '🥪', color: '#ce9a58', subtitle: 'Buying breakfast',
    lines: [
      ['Hi, what can I get for you?', '你好，您要点什么？'],
      ['Could I have a sandwich and a latte, please?', '请给我一个三明治和一杯拿铁。'],
      ['Anything else?', '还要别的吗？'],
      ['No, that is all. How much is it?', '不用了，就这些。多少钱？'],
      ['That is thirty-two yuan.', '一共三十二元。'],
      ['Can I pay by WeChat?', '可以用微信支付吗？'],
      ['Sure. Here is your receipt.', '可以，这是您的小票。']
    ],
    examples: [
      ['I would like it to go, please.', '我要带走。'],
      ['Could you make it without sugar?', '可以不加糖吗？'],
      ['Do you have anything quick to grab?', '有什么能快速拿走的吗？'],
      ['I am running late, so I will grab breakfast on the way.', '我要迟到了，路上随便买点早饭。']
    ]
  },
  {
    id: 'bus', group: '早晨与通勤', title: '坐公交', icon: '🚌', color: '#58a5a1', subtitle: 'Taking the bus',
    lines: [
      ['Excuse me, does this bus go downtown?', '打扰一下，这辆车去市中心吗？'],
      ['Yes, it does. Get on.', '是的，上车吧。'],
      ['How much is the fare?', '车费多少？'],
      ['Two yuan. You can tap your card.', '两元，刷卡就行。'],
      ['How many stops until the city center?', '到市中心还有几站？'],
      ['About six stops. It takes fifteen minutes.', '大概六站，十五分钟左右。'],
      ['Please let me know when we get there.', '到了请告诉我一声。']
    ],
    examples: [
      ['Which bus goes to the train station?', '哪路车去火车站？'],
      ['I missed my stop and had to walk back.', '我坐过站了，只好走回来。'],
      ['The bus is always crowded during rush hour.', '高峰期公交总是很挤。'],
      ['Do I need to change buses?', '我需要换车吗？']
    ]
  },
  {
    id: 'subway', group: '早晨与通勤', title: '坐地铁', icon: '🚇', color: '#657fb4', subtitle: 'Taking the subway',
    lines: [
      ['Which line should I take to the museum?', '去博物馆我该坐哪条线？'],
      ['Take line two and change at Central Station.', '坐二号线，在中央站换乘。'],
      ['Is it far from the exit?', '离出口远吗？'],
      ['No, it is a five-minute walk.', '不远，走五分钟。'],
      ['Where can I buy a ticket?', '哪里可以买票？'],
      ['There is a machine over there.', '那边有台自助机。'],
      ['The train is packed this morning.', '今天早上地铁很挤。']
    ],
    examples: [
      ['Mind the gap when you get off.', '下车时注意脚下。'],
      ['I usually take the subway to avoid traffic.', '我一般坐地铁，避开堵车。'],
      ['Which exit should I use?', '我该走哪个出口？'],
      ['The last train leaves at eleven.', '末班车十一点发车。']
    ]
  },
  {
    id: 'greet', group: '办公室与同事', title: '和同事打招呼', icon: '👋', color: '#4e9b82', subtitle: 'Greeting coworkers',
    lines: [
      ['Morning! How was your weekend?', '早！周末过得怎么样？'],
      ['Pretty good. I went hiking with my family.', '挺好的，我和家人去爬山了。'],
      ['That sounds fun. Was the weather nice?', '听起来不错，天气好吗？'],
      ['It was perfect, not too hot.', '很好，不太热。'],
      ['How about yours?', '你呢？'],
      ['I just stayed home and caught up on sleep.', '我就待在家补觉。'],
      ['Good to see you. Let us grab a coffee later.', '很高兴见到你，待会儿一起喝杯咖啡吧。']
    ],
    examples: [
      ['Long time no see. How have you been?', '好久不见，你最近怎么样？'],
      ['How is everything going?', '一切都好吗？'],
      ['Say hi to your team for me.', '代我向你们团队问好。'],
      ['I have not seen you around lately.', '最近没怎么见到你。']
    ]
  },
  {
    id: 'small-talk', group: '办公室与同事', title: '和同事聊天', icon: '☕', color: '#a47c67', subtitle: 'Small talk at work',
    lines: [
      ['How is your project going?', '你的项目进展如何？'],
      ['It is going well, thanks. We are almost done.', '进展不错，谢谢，快完成了。'],
      ['Any trouble with the deadline?', '交付时间上有问题吗？'],
      ['A little. We might need two more days.', '有点，可能还需要两天。'],
      ['Do you have any plans after work?', '你下班后有什么安排吗？'],
      ['I am going to the gym, then home.', '我去健身房，然后回家。'],
      ['Sounds like a good balance.', '听起来安排得挺平衡。']
    ],
    examples: [
      ['The weather is really nice today, is it not?', '今天天气真好，不是吗？'],
      ['Have you tried the new coffee shop downstairs?', '你试过楼下新开的咖啡店吗？'],
      ['I heard you got promoted. Congratulations!', '听说你升职了，恭喜！'],
      ['Let me know if you need a hand.', '需要帮忙跟我说。']
    ]
  },
  {
    id: 'work-talk', group: '办公室与同事', title: '聊工作', icon: '💻', color: '#567c94', subtitle: 'Talking about work',
    lines: [
      ['Could we review the schedule together?', '我们可以一起过一下进度表吗？'],
      ['Sure. Let us meet at ten.', '可以，我们十点碰一下。'],
      ['The first draft is ready for review.', '初稿已经可以审阅了。'],
      ['I will take a look this afternoon.', '我今天下午看一下。'],
      ['Can we push the deadline to Friday?', '截止时间能推到周五吗？'],
      ['That should be fine. I will confirm with the client.', '应该可以，我跟客户确认一下。'],
      ['I will send you the updated file after the meeting.', '会后我把更新后的文件发给你。']
    ],
    examples: [
      ['Let us touch base tomorrow morning.', '我们明天早上对一下进度。'],
      ['I am still waiting for feedback from the design team.', '我还在等设计团队的反馈。'],
      ['Could you copy me on that email?', '那封邮件能抄送我一份吗？'],
      ['We need to stay on schedule.', '我们得保证按计划推进。']
    ]
  },
  {
    id: 'jokes', group: '办公室与同事', title: '讲个笑话', icon: '😄', color: '#d38c53', subtitle: 'Sharing a joke',
    lines: [
      ['I heard a great joke this morning.', '我今天早上听了个很棒的笑话。'],
      ['Tell me. I need a laugh.', '说说看，我需要笑一下。'],
      ['Why did the computer go to the doctor?', '电脑为什么去看医生？'],
      ['I do not know. Why?', '不知道，为什么？'],
      ['Because it had a virus.', '因为它感染了病毒。'],
      ['Ha! That is terrible and funny at the same time.', '哈！又冷又好笑。'],
      ['I will be here all week.', '我这一周都在这儿（继续讲）。']
    ],
    examples: [
      ['That joke went right over my head.', '那个笑话我没听懂。'],
      ['You crack me up.', '你太逗了。'],
      ['I cannot stop laughing.', '我笑得停不下来。'],
      ['He has a great sense of humor.', '他很有幽默感。']
    ]
  },
  {
    id: 'lunch-break', group: '午餐与休息', title: '中午下班', icon: '🕛', color: '#d09b57', subtitle: 'Heading out for lunch',
    lines: [
      ['Are you ready for lunch?', '你准备去吃午饭了吗？'],
      ['Almost. Let me finish this email.', '快了，让我把这封邮件写完。'],
      ['Let us wrap this up and go.', '我们收个尾就走吧。'],
      ['Where do you want to eat?', '你想去哪儿吃？'],
      ['How about the noodle place around the corner?', '拐角那家面馆怎么样？'],
      ['Sounds good. I will be back in an hour.', '行，我一小时后回来。'],
      ['Do not forget to lock your screen.', '别忘了锁屏。']
    ],
    examples: [
      ['I am starving. Let us go now.', '我饿坏了，现在就去吧。'],
      ['Do you mind if I join you?', '介意我一起吗？'],
      ['Let us take a longer break today.', '今天我们多休息一会儿吧。'],
      ['I will grab something quick and eat at my desk.', '我随便买点，在工位吃。']
    ]
  },
  {
    id: 'restaurant', group: '午餐与休息', title: '吃午饭', icon: '🍜', color: '#cd7659', subtitle: 'Ordering lunch',
    lines: [
      ['Could we see the menu, please?', '可以给我们看下菜单吗？'],
      ['Here you are. Are you ready to order?', '给您。可以点餐了吗？'],
      ['I would like the grilled chicken salad.', '我要烤鸡沙拉。'],
      ['Anything to drink?', '要喝点什么吗？'],
      ['Just water, please.', '白水就行。'],
      ['How is everything?', '菜品还合口味吗？'],
      ['Could we get the check, please?', '麻烦结账。']
    ],
    examples: [
      ['Could I have this without onions?', '这个可以不放洋葱吗？'],
      ['We would like to split the bill.', '我们想分开付。'],
      ['This is delicious.', '这个很好吃。'],
      ['Do you take cards?', '可以刷卡吗？']
    ]
  },
  {
    id: 'food', group: '午餐与休息', title: '各种吃的', icon: '🍱', color: '#8ba65d', subtitle: 'Talking about food',
    lines: [
      ['What is your favorite comfort food?', '你最喜欢的暖心食物是什么？'],
      ['I love noodles, especially spicy ones.', '我喜欢面条，尤其是辣的。'],
      ['Have you tried the hot pot here?', '你试过这儿的火锅吗？'],
      ['Not yet. Is it good?', '还没有，好吃吗？'],
      ['It is amazing. You should try it.', '很棒，你应该试试。'],
      ['This tastes better than it looks.', '这个吃起来比看起来好吃。'],
      ['I could eat this every day.', '这个我天天吃都不腻。']
    ],
    examples: [
      ['I am not a big fan of spicy food.', '我不太能吃辣。'],
      ['This dish is a bit too salty for me.', '这道菜对我来说有点咸。'],
      ['Could I get a box for the leftovers?', '能给我个盒子打包吗？'],
      ['I am trying to eat more vegetables.', '我在努力多吃蔬菜。']
    ]
  },
  {
    id: 'drinks', group: '午餐与休息', title: '点饮料', icon: '🧋', color: '#7c8cac', subtitle: 'Ordering a drink',
    lines: [
      ['Could I get an iced tea with less sugar?', '可以给我一杯少糖冰茶吗？'],
      ['Sure. Would you like any ice?', '好的，需要加冰吗？'],
      ['No ice, please.', '不要冰。'],
      ['What size would you like?', '您要哪个杯型？'],
      ['Medium is fine.', '中杯就行。'],
      ['Anything else?', '还要别的吗？'],
      ['That is it, thanks.', '就这些，谢谢。']
    ],
    examples: [
      ['I will have a hot latte, please.', '我要一杯热拿铁。'],
      ['Could you make it less sweet?', '能少放点糖吗？'],
      ['I am trying to cut down on coffee.', '我在减少咖啡摄入。'],
      ['One more glass of water, please.', '再来一杯水。']
    ]
  },
  {
    id: 'nap', group: '午餐与休息', title: '午休', icon: '😴', color: '#697fa0', subtitle: 'Taking a short break',
    lines: [
      ['I am going to take a short nap.', '我准备小睡一会儿。'],
      ['Good idea. You look tired.', '好主意，你看起来很累。'],
      ['Wake me up in twenty minutes, please.', '请二十分钟后叫醒我。'],
      ['I will set an alarm for you.', '我给你定个闹钟。'],
      ['Thanks. I cannot sleep too long.', '谢谢，我不能睡太久。'],
      ['That little break helped a lot.', '小睡一会儿舒服多了。'],
      ['I feel much more awake now.', '我现在清醒多了。']
    ],
    examples: [
      ['I did not sleep well last night.', '我昨晚没睡好。'],
      ['I need a coffee to stay awake.', '我得喝杯咖啡才撑得住。'],
      ['A short walk helps me wake up.', '走一走能让我清醒。'],
      ['Let us keep the room quiet for a bit.', '我们让房间安静一会儿。']
    ]
  },
  {
    id: 'games', group: '午餐与休息', title: '和朋友玩游戏', icon: '🎲', color: '#9679ad', subtitle: 'Playing a game',
    lines: [
      ['Do you want to play a quick game?', '想玩一局小游戏吗？'],
      ['Sure, deal me in.', '好啊，算我一个。'],
      ['Your turn. Pick a card.', '轮到你了，抽一张。'],
      ['I am not very good at this.', '我不太擅长这个。'],
      ['You are doing fine. Just relax.', '你打得不错，放松点。'],
      ['Good game. Let us play again sometime.', '玩得不错，改天再来。'],
      ['Same time next week?', '下周同一时间？']
    ],
    examples: [
      ['It is your turn.', '轮到你了。'],
      ['I totally lost track of the score.', '我完全记不清比分了。'],
      ['Let us play one more round.', '再来一局。'],
      ['No fair, you peeked!', '不公平，你偷看了！']
    ]
  },
  {
    id: 'afternoon', group: '下午与下班', title: '下午上班', icon: '🗂️', color: '#588a9e', subtitle: 'Back to work',
    lines: [
      ['Let us get started on the next task.', '我们开始下一个任务吧。'],
      ['I have a meeting at three.', '我三点有个会。'],
      ['Could you take a look at this when you have a moment?', '你有空能看下这个吗？'],
      ['Sure, I will check it after my meeting.', '可以，我会后看。'],
      ['Do we need to update the client today?', '今天需要给客户更新吗？'],
      ['Yes, before six if possible.', '要，尽量六点前。'],
      ['I will send a short summary.', '我发个简短总结。']
    ],
    examples: [
      ['I am swamped this afternoon.', '我下午忙得不可开交。'],
      ['Can we move the meeting to four?', '会议能挪到四点吗？'],
      ['I will get back to you by the end of the day.', '我今天下班前回复你。'],
      ['Let us split the work.', '我们分一下工。']
    ]
  },
  {
    id: 'leave-work', group: '下午与下班', title: '晚上下班', icon: '🌇', color: '#d07b64', subtitle: 'Leaving the office',
    lines: [
      ['I am calling it a day.', '我今天就到这儿了。'],
      ['Already? You are leaving early.', '这就走？你今天走得早。'],
      ['I finished everything on my list.', '我清单上的都做完了。'],
      ['Nice. Have a good evening!', '不错，晚上愉快！'],
      ['You too. See you tomorrow.', '你也是，明天见。'],
      ['Do not stay too late.', '别待太晚。'],
      ['I will lock up when I leave.', '我走的时候锁门。']
    ],
    examples: [
      ['I am heading out.', '我先走了。'],
      ['Are you working late again?', '你又加班？'],
      ['Let us continue this tomorrow.', '这个明天再继续吧。'],
      ['Have a safe trip home.', '回家路上小心。']
    ]
  },
  {
    id: 'dinner', group: '晚上与休闲', title: '做晚饭', icon: '🍲', color: '#d47f51', subtitle: 'Making dinner',
    lines: [
      ['What do you feel like eating tonight?', '你今晚想吃什么？'],
      ['Let us make something simple.', '我们做点简单的吧。'],
      ['How about pasta with vegetables?', '蔬菜意面怎么样？'],
      ['Sounds good. Do we have everything?', '行，材料都有吗？'],
      ['We are out of garlic.', '大蒜用完了。'],
      ['I will pick some up on my way home.', '我回家路上买点。'],
      ['Dinner is almost ready.', '晚饭快好了。']
    ],
    examples: [
      ['Can you chop the onions?', '你能切下洋葱吗？'],
      ['It needs a little more salt.', '得再放点盐。'],
      ['I will set the table.', '我来摆桌子。'],
      ['Let us eat in the kitchen tonight.', '今晚我们在厨房吃吧。']
    ]
  },
  {
    id: 'movie', group: '晚上与休闲', title: '看电影', icon: '🎬', color: '#786d9f', subtitle: 'Watching a movie',
    lines: [
      ['What kind of movie are you in the mood for?', '你现在想看什么类型的电影？'],
      ['How about a comedy?', '喜剧怎么样？'],
      ['I have seen that one already.', '那部我看过了。'],
      ['Then let us try the new thriller.', '那试试新出的惊悚片。'],
      ['Is it scary?', '吓人吗？'],
      ['A little, but the reviews are good.', '有点，但评价不错。'],
      ['Let us turn on the subtitles.', '我们打开字幕吧。']
    ],
    examples: [
      ['The plot was a bit confusing.', '剧情有点绕。'],
      ['I fell asleep halfway through.', '我看到一半就睡着了。'],
      ['That ending was unexpected.', '那个结局很意外。'],
      ['Let us watch it on the big screen.', '我们在大银幕上看吧。']
    ]
  },
  {
    id: 'tv', group: '晚上与休闲', title: '看电视', icon: '📺', color: '#66839a', subtitle: 'Watching TV',
    lines: [
      ['Is there anything good on tonight?', '今晚有什么好看的？'],
      ['I have been following this series.', '我一直在追这部剧。'],
      ['What is it about?', '讲什么的？'],
      ['It is about a small town doctor.', '讲一个小镇医生的故事。'],
      ['Sounds interesting. Which channel?', '听着有意思，哪个台？'],
      ['It starts at eight on channel five.', '八点五频道。'],
      ['Let us watch one more episode.', '我们再看一集。']
    ],
    examples: [
      ['Could you turn it up a little?', '能开大声点吗？'],
      ['I missed the last episode.', '我错过了上一集。'],
      ['Let us skip the ads.', '我们跳过广告吧。'],
      ['The finale is next week.', '下周是大结局。']
    ]
  },
  {
    id: 'video-game', group: '晚上与休闲', title: '打游戏', icon: '🎮', color: '#688c70', subtitle: 'Playing video games',
    lines: [
      ['Do you want to play co-op?', '要不要一起玩合作模式？'],
      ['Sure, I will join your lobby.', '好啊，我进你的房间。'],
      ['I will cover you. Go ahead.', '我掩护你，你先走。'],
      ['Watch out on your left!', '小心你左边！'],
      ['Nice shot!', '打得好！'],
      ['One last round, then I am done.', '最后一局，然后我就不玩了。'],
      ['Good game. Let us play again tomorrow.', '打得不错，明天再玩。']
    ],
    examples: [
      ['My controller is out of battery.', '我的手柄没电了。'],
      ['The connection is lagging.', '网络卡了。'],
      ['Let us switch characters.', '我们换角色吧。'],
      ['I am still learning the controls.', '我还在熟悉操作。']
    ]
  },
  {
    id: 'wash-up', group: '晚上与休闲', title: '洗漱', icon: '🪥', color: '#5d9a9b', subtitle: 'Getting ready for bed',
    lines: [
      ['I am going to brush my teeth.', '我去刷牙。'],
      ['Do not forget to wash your face.', '别忘了洗脸。'],
      ['Can you hand me the towel?', '能把毛巾递给我吗？'],
      ['Here you go.', '给你。'],
      ['The water is a bit cold.', '水有点凉。'],
      ['I am ready for bed.', '我准备睡了。'],
      ['Turn off the light when you are done.', '弄完把灯关掉。']
    ],
    examples: [
      ['I need to take a shower first.', '我得先洗个澡。'],
      ['Where did I put my toothbrush?', '我把牙刷放哪儿了？'],
      ['The mirror is foggy.', '镜子起雾了。'],
      ['I will be out in five minutes.', '我五分钟就出来。']
    ]
  },
  {
    id: 'study', group: '晚上与休闲', title: '日常学习', icon: '📚', color: '#6481a5', subtitle: 'Daily study time',
    lines: [
      ['I am going to study English for twenty minutes.', '我准备学二十分钟英语。'],
      ['Let us review the new words first.', '我们先复习新词。'],
      ['How do you remember them so well?', '你怎么记得这么牢？'],
      ['I review them every day.', '我每天都复习。'],
      ['I learned a few useful phrases today.', '我今天学了几个实用短语。'],
      ['Try using them in a sentence.', '试着用它们造句。'],
      ['That is a good way to remember.', '这是记住的好办法。']
    ],
    examples: [
      ['I practice speaking for ten minutes every day.', '我每天练十分钟口语。'],
      ['Reading aloud helps with pronunciation.', '朗读对发音有帮助。'],
      ['I keep a notebook of new words.', '我把新词记在本子上。'],
      ['Do not be afraid of making mistakes.', '别怕犯错。']
    ]
  },
  {
    id: 'sleep', group: '晚上与休闲', title: '准备睡觉', icon: '🌙', color: '#77789a', subtitle: 'Going to sleep',
    lines: [
      ['I should get some sleep.', '我该睡了。'],
      ['It is already past eleven.', '已经十一点多了。'],
      ['I have an early start tomorrow.', '我明天要早起。'],
      ['Set the alarm for six thirty.', '闹钟定六点半。'],
      ['Do not stay up on your phone.', '别玩手机熬夜。'],
      ['Good night. Sleep well.', '晚安，好好睡。'],
      ['See you in the morning.', '早上见。']
    ],
    examples: [
      ['I cannot fall asleep.', '我睡不着。'],
      ['I need to stop drinking coffee at night.', '我晚上不能再喝咖啡了。'],
      ['I slept like a baby.', '我睡得很香。'],
      ['I am still tired after eight hours.', '睡了八小时还是累。']
    ]
  },
  {
    id: 'weekend', group: '周末出行', title: '周末出去玩', icon: '🏞️', color: '#609b78', subtitle: 'Weekend plans',
    lines: [
      ['Would you like to go somewhere this weekend?', '这个周末想不想出去走走？'],
      ['We could visit the park or check out the market.', '我们可以去公园或逛市集。'],
      ['I would rather do something outdoors.', '我更想户外活动。'],
      ['Then let us go hiking on Saturday.', '那周六去爬山吧。'],
      ['What time should we meet?', '我们几点碰面？'],
      ['Nine in the morning works for me.', '早上九点我可以。'],
      ['That sounds like a great plan.', '听起来是个好计划。']
    ],
    examples: [
      ['Do you have any plans for the weekend?', '周末有安排吗？'],
      ['I am free on Sunday afternoon.', '我周日下午有空。'],
      ['Let us check the weather first.', '我们先看下天气。'],
      ['I will book the tickets tonight.', '我今晚订票。']
    ]
  },
  {
    id: 'shopping', group: '周末出行', title: '周末逛街', icon: '🛍️', color: '#b57e9b', subtitle: 'Shopping together',
    lines: [
      ['I am just looking, thanks.', '我先随便看看，谢谢。'],
      ['Let me know if you need any help.', '需要帮忙跟我说。'],
      ['Do you have this in a smaller size?', '这个有小一号的吗？'],
      ['Let me check the back.', '我去后面看一下。'],
      ['How much is this one?', '这件多少钱？'],
      ['It is on sale, thirty percent off.', '在打折，七折。'],
      ['Let us grab a coffee after shopping.', '逛完我们去喝杯咖啡吧。']
    ],
    examples: [
      ['Can I try this on?', '我可以试穿吗？'],
      ['It fits perfectly.', '很合身。'],
      ['Do you have this in another color?', '这个有别的颜色吗？'],
      ['I will take it.', '我买了。']
    ]
  },
  {
    id: 'travel', group: '周末出行', title: '周末短途游', icon: '🚲', color: '#6289a3', subtitle: 'A day trip',
    lines: [
      ['What time should we leave?', '我们几点出发？'],
      ['Let us meet at the station at nine.', '九点车站碰面。'],
      ['I will bring some snacks and water.', '我带点零食和水。'],
      ['Do we need to book tickets in advance?', '需要提前订票吗？'],
      ['Yes, it is cheaper online.', '需要，网上买便宜些。'],
      ['How long does the trip take?', '路上要多久？'],
      ['About two hours by train.', '坐火车大概两小时。']
    ],
    examples: [
      ['Let us take the early train.', '我们坐早班车吧。'],
      ['I packed light for the trip.', '我行李带得很少。'],
      ['The view along the way is beautiful.', '沿途风景很美。'],
      ['Let us take a photo here.', '我们在这儿拍张照吧。']
    ]
  }
];