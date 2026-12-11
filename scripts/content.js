// Cohort content, taken from Kengan-Skool-Cohort-Plan-2027.docx. Edit freely in /admin after seeding.
// files: workbook PDFs (in storage/workbooks) attached to that week.
export const WEEKS = [
  {
    week: 0, title: 'Welcome week', summary: 'Get set up before we start together on Monday.',
    call_topic: 'Welcome call: Saturday 30 January, 10:00',
    proof_prompt: 'Post an intro in the WhatsApp community: who you are, how many hours a week you have, and your budget.',
    body: `Welcome to the founding cohort. For the next 12 weeks we all move together: a new week opens every Monday at 06:00, there is a live call every Wednesday at 19:00, you post your work on Friday and your scorecard on Sunday.

How the 12 weeks work:
- Weeks 1 to 7: test every method with a small, real test.
- Week 8: score your tests and choose a main method and a supporting one.
- Weeks 9 to 12: commit to your method with others in the same lane.
- Week 12: demo day, where everyone shows their results.

Plan on about 8 to 10 hours a week: an hour on weekday evenings and a 3 to 4 hour block on Saturday.

Read Workbook 00 this week. It explains the methods, what each costs to start and how the scorecard works.`,
    tasks: ['Join the WhatsApp community (link on your dashboard)', 'Read Workbook 00: Start Here and Foundations', 'Check your phone, data and laptop are ready', 'Post your intro', 'Put the Wednesday 19:00 calls in your calendar'],
    files: ['00-Start-Here-and-Foundations'],
  },
  {
    week: 1, title: 'Foundations and your first content', summary: 'Your baseline, your budget, your accounts, and daily content starts.',
    call_topic: 'How the cohort works; choosing from the method matrix',
    proof_prompt: 'Post your baseline scorecard and your first 3 videos.',
    body: `This week sets the baseline you will measure everything against, and starts the two slow tests that need the whole cohort to show results: content and marketplace approval.

Content needs 30 or more days of posting before the numbers mean anything, so it starts now and keeps running in the background while each week focuses on a new method.

Apply for your Amazon seller account this week too. Approval and verification take time, and you will need it in week 6.`,
    tasks: ['Fill in your baseline scorecard (week 1)', 'Set your budget for the 12 weeks', 'Choose your content niche', 'Apply for an Amazon seller account', 'Post a video every day from Wednesday'],
    files: ['06-Content-Creation-TikTok-and-YouTube'],
  },
  {
    week: 2, title: 'Building websites with AI', summary: 'Build one real website this week.',
    call_topic: 'Live build',
    proof_prompt: 'Post the live link and its PageSpeed score.',
    body: `Build one real site: your own, or one for a real business that has agreed to it. Never use a business's name, logo or photos without permission.

Work through Workbook 02 in order: plan the page, draft with AI, then fix speed and mobile layout. A site that loads fast on mobile data matters more in South Africa than one that looks impressive on a laptop.`,
    tasks: ['Choose the business you are building for (with permission)', 'Draft the site with AI', 'Publish it on a live link', 'Run PageSpeed Insights on mobile and fix the top issue'],
    files: ['02-Building-Websites-with-AI'],
  },
  {
    week: 3, title: 'Selling websites', summary: 'Find businesses without a website and start conversations.',
    call_topic: 'Pitch role-play',
    proof_prompt: 'Post your outreach tracker and any replies.',
    body: `Use the Google Maps method from Workbook 03 to list 50 local businesses with no website or a broken one. Contact 20 of them this week, in person or by message, using the scripts in the workbook.

The goal this week is conversations, not sales. Replies take days, so keep tracking them into weeks 4 and 5.`,
    tasks: ['List 50 businesses without a working website', 'Contact 20 of them', 'Log every contact and reply in your tracker', 'Book at least one follow-up conversation'],
    files: ['03-Selling-Websites'],
  },
  {
    week: 4, title: 'AI automations: build', summary: 'Build one automation you can demo.',
    call_topic: 'Fixing broken automations',
    proof_prompt: 'Post a 2-minute demo video of your automation working.',
    body: `Pick one automation from Workbook 04: a WhatsApp auto-reply, a booking flow or a follow-up sequence. Build it for a realistic business case and record it working end to end.

You need a working demo before you can sell, so this whole week goes into building it.`,
    tasks: ['Choose one automation from Workbook 04', 'Build it', 'Test it end to end three times', 'Record a 2-minute demo'],
    files: ['04-Selling-AI-Automations'],
  },
  {
    week: 5, title: 'Selling automations and freelancing', summary: 'Show your demo to businesses and start a freelance profile.',
    call_topic: 'Profile reviews',
    proof_prompt: 'Post your proposals sent and your content stats after 30 days.',
    body: `Show your demo to 10 businesses. At the same time, set up an Upwork or Fiverr profile using Workbook 05 and send 10 proposals. New profiles are slow to get their first job, so replies may take weeks.

This is also your 30-day content review: compare your views and followers now with week 1.`,
    tasks: ['Show your demo to 10 businesses', 'Set up your Upwork or Fiverr profile', 'Send 10 proposals', 'Do your 30-day content review'],
    files: ['05-Freelancing'],
  },
  {
    week: 6, title: 'Selling on Takealot and Amazon', summary: 'Score 10 products with the profit calculator.',
    call_topic: 'Product teardown',
    proof_prompt: 'Post your calculator sheet with 10 products scored.',
    body: `Use the profit calculator from Workbook 01 to score 10 products, with every fee included. Amazon's promotion (free FBA and 5% referral) ends on 31 March, so work out your profit with the normal fees too.

Buying stock is optional. Only use money you can afford to lose, and only after the numbers work at normal fees.`,
    tasks: ['Score 10 products with the calculator', 'Check each one at normal fees after 31 March', 'Decide: buy stock or not (optional)', 'If buying, send stock in and list it'],
    files: ['01-Selling-on-Takealot-and-Amazon'],
  },
  {
    week: 7, title: 'Live streaming', summary: 'Run three streams of 45 minutes or more.',
    call_topic: 'Stream set-up on a budget',
    proof_prompt: 'Post your stream stats: average viewers, follows, gifts.',
    body: `Run three live streams of at least 45 minutes each. Three streams are enough to see whether you can hold a room. Workbook 07 covers set-up from R0, data costs and keeping power on.`,
    tasks: ['Plan three streams', 'Stream 1', 'Stream 2', 'Stream 3', 'Record your stats for each'],
    files: ['07-Live-Streaming'],
  },
  {
    week: 8, title: 'Decision week', summary: 'Score every test and choose your method.',
    call_topic: 'How to read your scores',
    proof_prompt: 'Post your decision with your scores.',
    unlock_at: '2027-03-21T16:00:00Z', // Sunday 21 March 18:00, because Monday 22 March is a public holiday
    body: `This is a lighter week (Monday 22 March is a public holiday and Friday 26 March is Good Friday).

Score every method you tested from 1 (poor) to 5 (strong) on five things:
- Money: earned, or clearly close (a quote, an order)
- Signals: replies, views, sales, viewers
- Cost to keep going each month
- Rands per hour, now or likely in 3 months
- Whether you will still do it in 3 months

Your main method is your highest total. Your supporting method is the second, if it uses different hours. Then join that lane: Websites, Automations, Freelancing, Marketplace, or Content and streaming.`,
    tasks: ['Score every method', 'Choose your main and supporting method', 'Join your lane group'],
  },
  {
    week: 9, title: 'Commit: sprint 1', summary: 'Plan four weeks in your lane.',
    call_topic: 'Lane planning',
    proof_prompt: 'Post your four-week lane plan.',
    unlock_at: '2027-03-28T16:00:00Z', // Sunday 28 March 18:00, because Monday 29 March is Family Day
    body: `Another lighter week (Monday 29 March is Family Day). Write a four-week plan for your main method: what you will do each week, and the number that tells you it is working.

Marketplace lane: Amazon's normal fees apply from 1 April. Re-price before then.`,
    tasks: ['Write your four-week plan', 'Set one number to track weekly', 'Marketplace lane: re-price for 1 April fees'],
  },
  {
    week: 10, title: 'Commit: sprint 2', summary: 'Aim for a first paid result or three serious conversations.',
    call_topic: 'Hot seats by lane',
    proof_prompt: 'Post your progress and your number.',
    body: `Push for a first paid result, or at least three serious conversations with buyers. Bring your biggest blocker to Wednesday's call.`,
    tasks: ['Work your plan for the week', 'Track your number', 'Bring one blocker to the call'],
  },
  {
    week: 11, title: 'Commit: sprint 3', summary: 'Turn what works into a weekly routine.',
    call_topic: 'Pricing and offers',
    proof_prompt: 'Post your weekly routine and your numbers.',
    body: `Write down the routine that got you results so you can repeat it every week after the cohort. Marketplace lane: do your 30-day sales review.`,
    tasks: ['Write your weekly routine', 'Marketplace lane: 30-day sales review', 'Draft your 3-minute demo day talk'],
  },
  {
    week: 12, title: 'Showcase', summary: 'Final scorecard, demo day and your next 90 days.',
    call_topic: 'Wednesday: last Q&A. Saturday 24 April, 10:00: demo day',
    proof_prompt: 'Post your final scorecard.',
    body: `Fill in your final scorecard and compare it with week 1. On Saturday's demo day, everyone gives a 3-minute talk: what you tested, what you chose, and your numbers.

Then write your next 90-day plan. You keep access to the workbooks and your scorecards after the cohort ends.`,
    tasks: ['Final scorecard', 'Write your 90-day plan', 'Give your demo day talk'],
  },
];

export const WORKBOOKS = [
  ['00-Start-Here-and-Foundations', 'Workbook 00: Start Here and Foundations'],
  ['01-Selling-on-Takealot-and-Amazon', 'Workbook 01: Selling on Takealot and Amazon'],
  ['02-Building-Websites-with-AI', 'Workbook 02: Building Websites with AI'],
  ['03-Selling-Websites', 'Workbook 03: Selling Websites'],
  ['04-Selling-AI-Automations', 'Workbook 04: Selling AI Automations'],
  ['05-Freelancing', 'Workbook 05: Freelancing'],
  ['06-Content-Creation-TikTok-and-YouTube', 'Workbook 06: Content Creation on TikTok and YouTube'],
  ['07-Live-Streaming', 'Workbook 07: Live Streaming'],
];
