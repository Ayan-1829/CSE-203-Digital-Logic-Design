/* btntips.js — rest the mouse on any button for 1.5 seconds and a small box explains what it does (English and Bengali).
   Like the hover text of CSE-308's diagrams. A rule is [selector, English label or 0, English text, Bengali text];
   the first rule that fits a button wins, so special rules stand before general ones.
   {n} = the button's name as it is shown now ({l}: in small letters), {1} = the first group of the label pattern,
   {1-1} = that number minus one.
   One button can also carry its own text: data-btip="…" data-btip-bn="…".
   The keyboard focus shows the box too; touch screens have no hover, so nothing is shown there. */
(function () {
  var DELAY = 1500;
  var NAV = 'কিবোর্ডের';
  var R = [
    /* ---------- the bar of a chapter ---------- */
    ['#btn-menu', 0, 'Opens the list of all slides. Pick one to jump to it.', 'সব slide-এর তালিকা খোলে। যেকোনোটি বেছে সেখানে যান।'],
    ['#btn-menu-close', 0, 'Closes the list of slides.', 'Slide-এর তালিকা বন্ধ করে।'],
    ['#prev', /topic/i, 'Opens the topic before this one.', 'আগের topic খোলে।'],
    ['#prev', 0, 'Goes back to the slide before this one. The left arrow key does the same.', 'আগের slide-এ ফিরে যায়। ' + NAV + ' বাম তীর চাপলেও হয়।'],
    ['#next', /topic/i, 'Opens the topic after this one.', 'পরের topic খোলে।'],
    ['#next', 0, 'Goes to the next slide. The right arrow key does the same.', 'পরের slide-এ যায়। ' + NAV + ' ডান তীর চাপলেও হয়।'],
    ['#btn-fs', 0, 'Fills the whole screen with the slides. Press it again, or Esc, to go back.', 'পুরো পর্দা জুড়ে slide দেখায়। আবার চাপলে বা Esc চাপলে আগের মতো হয়।'],
    ['#btn-help', 0, 'Opens the help: the keyboard keys, drawing on a slide, and your saved data.', 'সহায়তা খোলে: কিবোর্ডের key, slide-এ আঁকা আর আপনার জমা রাখা তথ্য।'],
    ['#btn-lang', 0, 'Changes the slides from English to Bengali. The L key does the same.', 'Slide বাংলা থেকে ইংরেজিতে বদলায়। L চাপলেও হয়।'],
    ['#btn-theme', 0, 'Changes between light and dark colours.', 'হালকা আর গাঢ় রঙের মধ্যে বদলায়।'],
    ['#btn-feedback', 0, 'Opens a short form to report a mistake or to ask a question.', 'ভুল জানানোর বা প্রশ্ন করার একটি ছোট form খোলে।'],
    ['#bk-menu-btn', 0, 'Opens a menu with the level, the colours, the other pages and feedback.', 'একটি menu খোলে: level, রঙ, অন্য page আর মতামত।'],
    ['#bk-side-btn,#bk-rail', 0, 'Hides or shows the list of chapters on the left.', 'বাম দিকের chapter-এর তালিকা লুকায় বা দেখায়।'],
    ['.bk-exp', 0, 'Opens or closes the list of sub-topics here.', 'এখানকার উপ-topic-এর তালিকা খোলে বা বন্ধ করে।'],
    ['.bk-seg-b[data-view="slides"]', 0, 'Shows the chapter as slides, one at a time.', 'Chapter-টি slide হিসেবে দেখায়, একবারে একটি।'],
    ['.bk-seg-b[data-view="book"]', 0, 'Shows the whole chapter on one page, with extra explanations between the slides.', 'পুরো chapter এক page-এ দেখায়, slide-গুলোর মাঝে বাড়তি ব্যাখ্যাসহ।'],
    ['.bk-book-link', 0, 'Opens the chapters as a book: a whole chapter on one page.', 'Chapter-গুলো বইয়ের মতো খোলে: এক page-এ পুরো chapter।'],
    ['.bk-home', 0, 'Goes to the home page with all chapters.', 'সব chapter-এর home page-এ নিয়ে যায়।'],
    ['.bk-slno', 0, 'Opens this part as a slide.', 'এই অংশটি slide হিসেবে খোলে।'],
    ['.lv-b:nth-of-type(1)', 0, 'Shows only the essentials: fewer slides, in the easiest words.', 'শুধু সবচেয়ে দরকারি অংশ দেখায়: কম slide, সবচেয়ে সহজ ভাষা।'],
    ['.lv-b:nth-of-type(2)', 0, 'Shows the full course. This is the normal level.', 'পুরো course দেখায়। এটিই সাধারণ level।'],
    ['.lv-b:nth-of-type(3)', 0, 'Shows everything, with extra slides that go deeper.', 'সব কিছু দেখায়, আরও গভীর বাড়তি slide-সহ।'],

    /* ---------- links that look like buttons ---------- */
    ['a.bk-link[href$="index.html"]', 0, 'Goes to the home page with all chapters.', 'সব chapter-এর home page-এ নিয়ে যায়।'],
    ['a.bk-link,.topnav a', /All (chapters|topics)/, 'Goes to the home page with all chapters.', 'সব chapter-এর home page-এ নিয়ে যায়।'],
    ['a.bk-link,.topnav a', /Course outline/, 'Opens the course outline: what each topic teaches.', 'Course outline খোলে: কোন topic-এ কী শেখানো হয়।'],
    ['a.bk-link,.topnav a', /Practice/, 'Opens practice problems and quick drills for all chapters.', 'সব chapter-এর অনুশীলন আর ছোট ছোট drill খোলে।'],
    ['a.bk-link,.topnav a', /Projects/, 'Opens small projects to build, with a list of steps to tick.', 'বানানোর জন্য ছোট project খোলে, টিক দেওয়ার মতো ধাপসহ।'],
    ['a.bk-link,.topnav a,a.btn', /Quick games/, 'Opens the page with all the games.', 'সব game-এর page খোলে।'],
    ['a.bk-link,.topnav a', /Quick reference/, 'Opens the formulas and tables of the course on one page.', 'Course-এর সূত্র আর table এক page-এ খোলে।'],
    ['a.btn', /^(Back to )?all topics/i, 'Goes to the home page with all chapters.', 'সব chapter-এর home page-এ নিয়ে যায়।'],
    ['a.btn', /^Next topic/, 'Opens the first slide of the next topic.', 'পরের topic-এর প্রথম slide খোলে।'],
    ['a.btn', /^Start$/, 'Goes to the next slide, where the topic begins.', 'পরের slide-এ যায়, যেখান থেকে topic শুরু।'],
    ['a.btn', /^Start with topic/, 'Opens the first slide of topic 1.', 'Topic 1-এর প্রথম slide খোলে।'],
    ['a.btn', /^Open topic (\d+)/, 'Opens topic {1}, where this part is explained.', 'Topic {1} খোলে, যেখানে এই অংশটি বোঝানো আছে।'],
    ['a.btn', /Gate Forge/, 'Opens Gate Forge, a website where you can build a circuit yourself.', 'Gate Forge খোলে: একটি website, যেখানে নিজে circuit বানানো যায়।'],
    ['a.btn', /Inside the Computer/, 'Opens Inside the Computer, a website that shows the parts of a computer.', 'Inside the Computer খোলে: একটি website, যা computer-এর অংশগুলো দেখায়।'],
    ['a.btn', /K-map/, 'Opens the K-map tool of topic 4.', 'Topic 4-এর K-map tool খোলে।'],
    ['a.al,a.toolcard', /Gate Forge/, 'Opens Gate Forge, a website where you can build this circuit yourself.', 'Gate Forge খোলে: একটি website, যেখানে এই circuit নিজে বানানো যায়।'],
    ['a.al,a.toolcard', /Inside the Computer/, 'Opens Inside the Computer, a website that shows where this part sits in a computer.', 'Inside the Computer খোলে: একটি website, যা দেখায় computer-এ এই অংশটি কোথায় থাকে।'],
    ['a.al,a.toolcard', 0, 'Opens another website with more about this.', 'এ নিয়ে আরও জানার জন্য অন্য একটি website খোলে।'],

    /* ---------- drawing on a slide ---------- */
    ['.anno-toggle', 0, 'Opens or closes the drawing tools, to write on this slide.', 'আঁকার tool খোলে বা বন্ধ করে, যাতে এই slide-এর উপর লেখা যায়।'],
    ['.anno-page-close', 0, 'Closes the blank page and goes back to the slide.', 'ফাঁকা page বন্ধ করে slide-এ ফিরে যায়।'],
    ['.anno-page-btn', 0, 'Opens a blank page for quick drawing.', 'দ্রুত আঁকার জন্য একটি ফাঁকা page খোলে।'],
    ['.anno-clear', 0, 'Deletes all your drawings on this slide.', 'এই slide-এ আপনার সব আঁকা মুছে ফেলে।'],
    ['.anno-hist', /^Undo/, 'Takes back the last thing you drew.', 'শেষ আঁকাটি ফিরিয়ে নেয়।'],
    ['.anno-hist', /^Redo/, 'Brings back what you have just undone.', 'এইমাত্র ফিরিয়ে নেওয়া আঁকাটি আবার আনে।'],
    ['.anno-tool[data-tool="select"]', 0, 'Stops drawing, so you can click and scroll the slide again.', 'আঁকা থামায়, যাতে আবার slide-এ click আর scroll করা যায়।'],
    ['.anno-tool[data-tool="pencil"]', 0, 'Draws freely with the mouse, like a pencil.', 'Mouse দিয়ে pencil-এর মতো আঁকে।'],
    ['.anno-tool[data-tool="highlight"]', 0, 'Marks something with a wide line that fades away after a few seconds.', 'চওড়া দাগ দিয়ে চিহ্ন দেয়; কয়েক সেকেন্ড পরে দাগটি মিলিয়ে যায়।'],
    ['.anno-tool[data-tool="line"]', 0, 'Draws a straight line.', 'একটি সোজা রেখা আঁকে।'],
    ['.anno-tool[data-tool="arrow"]', 0, 'Draws an arrow that points where you stop.', 'একটি তীর আঁকে; যেখানে থামেন, তীর সেদিকে দেখায়।'],
    ['.anno-tool[data-tool="rect"]', 0, 'Draws a rectangle.', 'একটি আয়তক্ষেত্র আঁকে।'],
    ['.anno-tool[data-tool="circle"]', 0, 'Draws a circle or an oval.', 'একটি বৃত্ত বা ডিম্বাকার আঁকে।'],
    ['.anno-tool[data-tool="eraser"]', 0, 'Removes the drawing that you touch.', 'যে আঁকা ছোঁবেন, সেটি মুছে দেয়।'],
    ['.anno-swatch', 0, 'Uses this colour for your next drawing.', 'পরের আঁকায় এই রঙ ব্যবহার করে।'],
    ['.anno-any', 0, 'Opens more colours to choose from.', 'বেছে নেওয়ার জন্য আরও রঙ খোলে।'],
    ['.anno-hue', 0, 'Slide it to choose the colour.', 'সরিয়ে রঙ বেছে নিন।'],
    ['.anno-lit', 0, 'Slide it to make the colour darker or lighter.', 'সরিয়ে রঙ গাঢ় বা হালকা করুন।'],
    ['.anno-hex', 0, 'Type the code of a colour, for example #2563EB.', 'কোনো রঙের code লিখুন, যেমন #2563EB।'],
    ['.anno-fade,.anno-fade-input', 0, 'Sets after how many seconds the highlighter fades away.', 'Highlighter-এর দাগ কত সেকেন্ড পরে মিলিয়ে যাবে, তা ঠিক করে।'],
    ['.anno-cf-ok', 0, 'Yes, delete the drawings.', 'হ্যাঁ, আঁকাগুলো মুছে ফেলে।'],
    ['.anno-cf-btn', 0, 'Changes nothing and closes this question.', 'কিছু বদলায় না, এই প্রশ্নটি বন্ধ করে।'],

    /* ---------- figures ---------- */
    ['.fz-btn', 0, 'Opens this figure in a large view. Its buttons work there too.', 'ছবিটি বড় করে খোলে। এর button-গুলো সেখানেও কাজ করে।'],
    ['.fz-t[data-z="in"]', 0, 'Makes the figure larger.', 'ছবিটি আরও বড় করে।'],
    ['.fz-t[data-z="out"]', 0, 'Makes the figure smaller.', 'ছবিটি ছোট করে।'],
    ['.fz-t[data-z="fit"]', 0, 'Fits the whole figure on the screen.', 'পুরো ছবিটি পর্দায় আঁটায়।'],
    ['.fz-t[data-z="close"]', 0, 'Closes the large view. The Esc key does the same.', 'বড় ছবি বন্ধ করে। Esc চাপলেও হয়।'],
    ['.xbtn', 0, 'Gives one clock pulse. The flip-flop reads its inputs at that moment.', 'একটি clock pulse দেয়। ঠিক তখনই flip-flop তার input পড়ে।'],
    ['.xq', 0, 'Explains why this input is not allowed.', 'এই input কেন দেওয়া যায় না, তা বুঝিয়ে দেয়।'],
    ['.xwhy-x', 0, 'Closes this explanation.', 'এই ব্যাখ্যা বন্ধ করে।'],
    ['.xsw', /^PRE′/, 'Preset. Turn it to 0 and Q becomes 1 at once, without the clock.', 'Preset। এটি 0 করলে clock ছাড়াই Q সঙ্গে সঙ্গে 1 হয়।'],
    ['.xsw', /^PRE/, 'Preset. Turn it to 1 and Q becomes 1 at once, without the clock.', 'Preset। এটি 1 করলে clock ছাড়াই Q সঙ্গে সঙ্গে 1 হয়।'],
    ['.xsw', /^CLR′/, 'Clear. Turn it to 0 and Q becomes 0 at once, without the clock.', 'Clear। এটি 0 করলে clock ছাড়াই Q সঙ্গে সঙ্গে 0 হয়।'],
    ['.xsw', /^CLR/, 'Clear. Turn it to 1 and Q becomes 0 at once, without the clock.', 'Clear। এটি 1 করলে clock ছাড়াই Q সঙ্গে সঙ্গে 0 হয়।'],
    ['.xsw', 0, 'Click to change this input between 0 and 1. Q and Q′ follow.', 'Click করলে এই input 0 আর 1-এর মধ্যে বদলায়। Q আর Q′ সেই অনুযায়ী বদলায়।'],
    ['.fsel-bar [data-k="t"]', 0, 'Draws the {n} type.', '{n} ধরনটি আঁকে।'],
    ['.fsel-bar [data-k="f"]', 0, 'Draws the circuit with {n} gates.', '{n} gate দিয়ে circuit-টি আঁকে।'],
    ['.fsel-bar [data-k="g"]', 0, 'Shows what the {n} gate gives for each input.', 'প্রতিটি input-এ {n} gate কী দেয়, তা দেখায়।'],
    ['.fsel-c', /Clock/, 'Adds or removes the clock. Without the clock, the circuit reacts at once.', 'Clock যোগ করে বা সরায়। Clock ছাড়া circuit সঙ্গে সঙ্গে সাড়া দেয়।'],
    ['.fsel-c', /Preset/, 'Adds or removes the Preset input, which sets Q to 1 at once.', 'Preset input যোগ করে বা সরায়। এটি Q-কে সঙ্গে সঙ্গে 1 করে।'],
    ['.fsel-c', /Clear/, 'Adds or removes the Clear input, which makes Q = 0 at once.', 'Clear input যোগ করে বা সরায়। এটি Q-কে সঙ্গে সঙ্গে 0 করে।'],

    /* ---------- step-by-step parts ---------- */
    ['[data-gwb="back"]', 0, 'Goes one gate back.', 'এক gate পেছনে যায়।'],
    ['[data-gwb="next"]', 0, 'Shows the next gate. After the last gate, it starts the next case.', 'পরের gate দেখায়। শেষ gate-এর পরে পরের case শুরু করে।'],
    ['[data-gwb="play"]', 0, 'Shows all the gates by itself, one after the other. Press again to stop.', 'সব gate নিজে নিজে একে একে দেখায়। আবার চাপলে থামে।'],
    ['[data-gwb="end"]', 0, 'Jumps to the final Q and Q′ of this case.', 'এই case-এর শেষ Q আর Q′-এ চলে যায়।'],
    ['[data-gwb]', 0, 'Shows the version made with {n} gates.', '{n} gate দিয়ে বানানো রূপটি দেখায়।'],
    ['.gw-t tbody tr', 0, 'Shows this case, gate by gate.', 'এই case-টি gate ধরে ধরে দেখায়।'],
    ['.st-bar .btn', /Back/, 'Goes one step back.', 'এক ধাপ পেছনে যায়।'],
    ['.st-bar .btn', /Next/, 'Shows the next step.', 'পরের ধাপ দেখায়।'],
    ['.st-bar .btn', /Play/, 'Shows all the steps by itself, one after the other.', 'সব ধাপ নিজে নিজে একে একে দেখায়।'],
    ['.st-bar .btn', /Pause/, 'Stops at this step.', 'এই ধাপে থামায়।'],
    ['.st-bar .btn', /Show all/, 'Jumps to the last step, with everything shown.', 'শেষ ধাপে চলে যায়, সব কিছু দেখিয়ে।'],
    ['.sumb', 0, 'Shows how this sum is changed into BCD.', 'এই যোগফলকে কীভাবে BCD-তে বদলানো হয়, তা দেখায়।'],
    ['tr[data-r]', 0, 'Click a row to see how it is worked out.', 'কোনো row-তে click করলে তার হিসাব দেখা যায়।'],

    /* ---------- live circuits ---------- */
    ['.lab-ctl .btn', /^Step clock/, 'Moves the clock once, so you can watch one change at a time.', 'Clock একবার চালায়, যাতে একবারে একটি করে পরিবর্তন দেখা যায়।'],
    ['.btn', /^Run clock/, 'Lets the clock run by itself.', 'Clock নিজে নিজে চলতে থাকে।'],
    ['.btn', /^Pause clock/, 'Stops the clock.', 'Clock থামায়।'],
    ['.lab-ctl .btn', /^Reset/, 'Puts the flip-flops back to their starting state.', 'Flip-flop-গুলোকে শুরুর অবস্থায় ফেরায়।'],
    ['.btn', /^Show truth table/, 'Shows the output for every combination of the switches.', 'Switch-গুলোর প্রতিটি combination-এ output কী হয়, তা দেখায়।'],
    ['.btn', /^Hide truth table/, 'Hides the truth table again.', 'Truth table আবার লুকায়।'],
    ['.lab-set .btn', /^AND, OR, NOT/, 'Shows the function built with AND, OR and NOT gates.', 'AND, OR আর NOT gate দিয়ে বানানো function-টি দেখায়।'],
    ['.lab-set .btn', /^(NAND|NOR) only/, 'Shows the same function built with {1} gates only.', 'একই function শুধু {1} gate দিয়ে বানানো অবস্থায় দেখায়।'],
    ['.lab-set .btn', /^MOD-(\d+)/, 'Shows the counter that counts from 0 to {1-1} and then starts again.', 'যে counter 0 থেকে {1-1} পর্যন্ত গুনে আবার শুরু করে, সেটি দেখায়।'],
    ['.lab-set .btn', /^÷ (\d+)/, 'Shows the circuit whose output is {1} times slower than the clock.', 'যে circuit-এর output clock-এর চেয়ে {1} গুণ ধীর, সেটি দেখায়।'],
    ['.lab-set .btn', /^Binary to Gray/, 'Shows the circuit that changes binary into Gray code.', 'Binary-কে Gray code-এ বদলানোর circuit দেখায়।'],
    ['.lab-set .btn', /^Gray to binary/, 'Shows the circuit that changes Gray code back into binary.', 'Gray code-কে আবার binary-তে বদলানোর circuit দেখায়।'],
    ['.lab-set .btn', /^Up/, 'Shows the up counter. Its AND gates read the Q outputs.', 'Up counter দেখায়। এর AND gate-গুলো Q output পড়ে।'],
    ['.lab-set .btn', /^Down/, 'Shows the down counter. Its AND gates read the Q′ outputs.', 'Down counter দেখায়। এর AND gate-গুলো Q′ output পড়ে।'],
    ['.lab-set .btn', /^(Falling|Rising) \+ (Q′?)/, '{1} edge, and each clock comes from {2} of the stage before. See if it counts up or down.', '{1} edge, আর প্রতিটি clock আসে আগের ধাপের {2} থেকে। উপরে গোনে না নিচে, দেখুন।'],
    ['.lab-set .btn', 0, 'Shows this version of the circuit: {n}.', 'Circuit-এর এই রূপটি দেখায়: {n}।'],
    ['.comp[data-t="SWITCH"]', /^HIGH/, 'This input is always meant to be 1. Click it to see what happens at 0.', 'এই input সব সময় 1 থাকার কথা। Click করে দেখুন 0 হলে কী হয়।'],
    ['.comp[data-t="SWITCH"]', 0, 'Click to change {n} between 0 and 1.', 'Click করলে {n} 0 আর 1-এর মধ্যে বদলায়।'],
    ['.comp[data-t="CLOCK"]', 0, 'Click to change the clock between 0 and 1 by hand.', 'Click করে clock হাতে 0 আর 1-এর মধ্যে বদলান।'],
    ['.comp[data-t="BUTTON"]', 0, 'A push button. It gives one short pulse on {n}, and then goes back.', 'একটি push button। {n}-এ একটি ছোট pulse দেয়, তারপর আগের মতো হয়।'],

    /* ---------- demos ---------- */
    ['[data-demo="1"] button', /^Digital/, 'Draws a digital signal. It has only two levels, 0 and 1.', 'Digital signal আঁকে। এর শুধু দুটি level: 0 আর 1।'],
    ['[data-demo="1"] button', /^Analog/, 'Draws an analog signal. It can have any value in between.', 'Analog signal আঁকে। এর মান মাঝের যেকোনো কিছু হতে পারে।'],
    ['[data-demo="1"] button', /^New noise/, 'Makes new random noise on the signal.', 'Signal-এ নতুন এলোমেলো noise বসায়।'],
    ['[data-demo="1"] input', 0, 'Slide it to make the noise weaker or stronger.', 'সরিয়ে noise কম বা বেশি করুন।'],
    ['[data-demo="2"] [role="tab"]', 0, 'Shows the working for {l}.', '{n}-এর হিসাব দেখায়।'],
    ['[data-demo="2"] .seg button', /bits$/, 'Writes the signed number in {n}.', 'চিহ্নযুক্ত সংখ্যাটি {n}-এ লেখে।'],
    ['[data-demo="2"] .seg button', 0, 'Choose this if the number you type is in {l}.', 'আপনার লেখা সংখ্যাটি {n}-এ হলে এটি বেছে নিন।'],
    ['[data-demo="2"] select', /^From/, 'Choose the base of the number you type.', 'যে সংখ্যা লিখছেন, তার base বেছে নিন।'],
    ['[data-demo="2"] select', 0, 'Choose the base you want as the answer.', 'উত্তর যে base-এ চান, সেটি বেছে নিন।'],
    ['[data-demo="2"] input', 0, 'Type your own number here. The answer changes at once.', 'এখানে নিজের সংখ্যা লিখুন। উত্তর সঙ্গে সঙ্গে বদলায়।'],
    ['[data-demo="3"] .seg button', 0, 'Shows the {n} gate with its symbol and truth table.', '{n} gate-এর symbol আর truth table দেখায়।'],
    ['.eqop', /Sum of minterms/, 'Writes Σm( ) in the box, to type a list of minterms.', 'Box-এ Σm( ) লেখে, minterm-এর তালিকা দেওয়ার জন্য।'],
    ['.eqop', /Product of maxterms/, 'Writes ΠM( ) in the box, to type a list of maxterms.', 'Box-এ ΠM( ) লেখে, maxterm-এর তালিকা দেওয়ার জন্য।'],
    ['.eqop', /Insert (\w+)/, 'Writes the {1} sign in the box.', 'Box-এ {1} চিহ্ন বসায়।'],
    ['.btn', /^Show minimal SOP|^Show this as a circuit/, 'Draws the shortest answer as a circuit.', 'সবচেয়ে ছোট উত্তরটি circuit হিসেবে আঁকে।'],
    ['.btn', /^Hide the circuit/, 'Hides the circuit again.', 'Circuit আবার লুকায়।'],
    ['[data-demo="3"] .btn', 0, 'Puts this expression in the box and simplifies it.', 'এই expression-টি box-এ বসিয়ে সরল করে।'],
    ['[data-demo="3"] input', /^Second/, 'Type a second expression here, to check if both are equal.', 'দুটি সমান কি না দেখতে এখানে দ্বিতীয় expression লিখুন।'],
    ['[data-demo="3"] input', 0, 'Type a Boolean expression, for example AB + A\'C.', 'একটি Boolean expression লিখুন, যেমন AB + A\'C।'],
    ['.kcell', 0, 'Click to change this cell: 0, then 1, then X (don’t care).', 'Click করলে cell-টি বদলায়: 0, তারপর 1, তারপর X (don’t care)।'],
    ['[data-demo="4"] button', /^(\d) variables/, 'Makes an empty K-map for {1} variables.', '{1}টি variable-এর K-map বানায়।'],
    ['[data-demo="4"] button', /^Group 1s/, 'Groups the 1s. The answer is a sum of products.', '1-গুলোর group করে। উত্তর হয় sum of products।'],
    ['[data-demo="4"] button', /^Group 0s/, 'Groups the 0s. The answer is a product of sums.', '0-গুলোর group করে। উত্তর হয় product of sums।'],
    ['[data-demo="4"] button', /^Minimal cover/, 'Shows only the groups that the shortest answer needs.', 'সবচেয়ে ছোট উত্তরের জন্য যে group-গুলো লাগে, শুধু সেগুলো দেখায়।'],
    ['[data-demo="4"] button', /^All prime/, 'Shows every group that cannot be made larger.', 'যে group আর বড় করা যায় না, তার সবগুলো দেখায়।'],
    ['[data-demo="4"] button', /^Step by step/, 'Shows the groups one after the other.', 'Group-গুলো একে একে দেখায়।'],
    ['[data-demo="4"] button', /^Fill map/, 'Puts your minterms or expression into the map.', 'আপনার minterm বা expression map-এ বসায়।'],
    ['[data-demo="4"] button', /^Clear map/, 'Sets every cell back to 0.', 'সব cell আবার 0 করে।'],
    ['[data-demo="4"] button', /^Next step/, 'Adds the next group.', 'পরের group যোগ করে।'],
    ['[data-demo="4"] button', /^Show all groups/, 'Shows all the groups at once.', 'সব group একসঙ্গে দেখায়।'],
    ['[data-demo="4"] button', /^Restart/, 'Starts again from the first group.', 'প্রথম group থেকে আবার শুরু করে।'],
    ['[data-demo="4"] select', 0, 'Choose a ready example to fill the map.', 'Map ভরার জন্য একটি তৈরি উদাহরণ বেছে নিন।'],
    ['[data-demo="4"] input', 0, 'Type minterms such as 1, 3, 5, or an expression.', 'Minterm লিখুন, যেমন 1, 3, 5, অথবা একটি expression।'],
    ['[data-demo="5"] button', /^Add/, 'M = 0: the circuit adds A and B.', 'M = 0: circuit A আর B যোগ করে।'],
    ['[data-demo="5"] button', /^Subtract/, 'M = 1: the circuit finds A − B. It inverts B and adds 1.', 'M = 1: circuit A − B বের করে। এটি B উল্টে 1 যোগ করে।'],
    ['[data-demo="6"] [role="tab"]', 0, 'Shows the {l} and its switches.', '{n} আর তার switch-গুলো দেখায়।'],
    ['[data-demo="6"] button', /^Basic encoder/, 'A simple encoder. Only one input may be 1 at a time.', 'সাধারণ encoder। একবারে শুধু একটি input 1 হতে পারে।'],
    ['[data-demo="6"] button', /^Priority encoder/, 'If several inputs are 1, the one with the highest number wins.', 'কয়েকটি input 1 হলে সবচেয়ে বড় নম্বরেরটি গোনা হয়।'],
    ['[data-demo="6"] .seg button', 0, 'Changes the circuit to the {n} size.', 'Circuit-টি {n} আকারে বদলায়।'],
    ['[data-demo="7"] button', /^Manual clock/, 'You change CLK yourself, with its switch.', 'CLK আপনি নিজে তার switch দিয়ে বদলান।'],
    ['[data-demo="7"] button', /^Auto clock/, 'CLK goes up and down by itself as you step.', 'ধাপ এগোলে CLK নিজে নিজে ওঠে আর নামে।'],
    ['[data-demo="7"] .btn', /^Step/, 'Moves the time on by one step and adds it to the timing diagram.', 'সময় এক ধাপ এগোয়, আর timing diagram-এ তা যোগ হয়।'],
    ['[data-demo="7"] .btn', /^Run/, 'Steps on by itself. Change the inputs while it runs.', 'নিজে নিজে ধাপ এগোয়। চলার সময় input বদলান।'],
    ['[data-demo="7"] .btn', /^Pause/, 'Stops the timing diagram.', 'Timing diagram থামায়।'],
    ['[data-demo="7"] .btn', /^Reset/, 'Clears the timing diagram and starts again with Q = 0.', 'Timing diagram মুছে Q = 0 দিয়ে আবার শুরু করে।'],
    ['[data-demo="7"] .seg button', 0, 'Tries the {n}. The inputs and the diagram change with it.', '{n} চালায়। সেই অনুযায়ী input আর diagram বদলায়।'],
    ['[data-demo="8"] button', /^Moore/, 'Moore machine: the output depends only on the state.', 'Moore machine: output শুধু state-এর উপর নির্ভর করে।'],
    ['[data-demo="8"] button', /^Mealy/, 'Mealy machine: the output depends on the state and on the input.', 'Mealy machine: output state আর input দুটির উপরই নির্ভর করে।'],
    ['[data-demo="8"] button', /^Overlapping/, 'The last bits of one match may also start the next match.', 'এক মিলের শেষ bit পরের মিলের শুরু হতে পারে।'],
    ['[data-demo="8"] button', /^Non-overlapping/, 'After a match, the search starts again from the beginning.', 'একবার মিললে আবার প্রথম থেকে খোঁজা শুরু হয়।'],
    ['[data-demo="8"] button', /^Three 1s/, 'The machine looks for three 1s in a row.', 'Machine পরপর তিনটি 1 খোঁজে।'],
    ['[data-demo="8"] button', /^Pattern (\d+)/, 'The machine looks for the pattern {1}.', 'Machine {1} pattern খোঁজে।'],
    ['[data-demo="8"] button', /^Input (\d)/, 'Sends a {1} into the machine, and it moves to the next state.', 'Machine-এ একটি {1} পাঠায়, আর সেটি পরের state-এ যায়।'],
    ['[data-demo="8"] button', /^Feed/, 'Sends all these bits in, one after the other.', 'এই bit-গুলো একে একে সব পাঠায়।'],
    ['[data-demo="8"] button', /^Reset/, 'Goes back to the first state and clears the bits.', 'প্রথম state-এ ফেরে আর bit-গুলো মুছে দেয়।'],
    ['[data-demo="9"] .seg button', /^Up$/, 'Counts up: 0, 1, 2, 3 and so on.', 'উপরের দিকে গোনে: 0, 1, 2, 3 …'],
    ['[data-demo="9"] .seg button', /^Down/, 'Counts down, from the largest number to 0.', 'নিচের দিকে গোনে, সবচেয়ে বড় সংখ্যা থেকে 0 পর্যন্ত।'],
    ['[data-demo="9"] .seg button', /^Up\/down/, 'Counts in both directions. A switch chooses which one.', 'দুই দিকেই গোনে। কোন দিকে, তা একটি switch ঠিক করে।'],
    ['[data-demo="9"] .seg button', /^MOD-N/, 'Goes back to 0 after N states. You choose N.', 'N টি state-এর পরে 0-তে ফেরে। N আপনি ঠিক করেন।'],
    ['[data-demo="9"] .seg button', /^Ring/, 'A single 1 moves round and round.', 'একটি 1 ঘুরতে থাকে।'],
    ['[data-demo="9"] .seg button', /^Johnson/, 'Fills up with 1s, and then with 0s.', 'আগে 1 দিয়ে ভরে, তারপর 0 দিয়ে।'],
    ['[data-demo="9"] .seg button', /^(\d) bits/, 'Uses {1} flip-flops, one for each bit.', '{1}টি flip-flop ব্যবহার করে, প্রতি bit-এ একটি।'],
    ['[data-demo="9"] .btn', /^Clock pulse/, 'Gives one clock pulse. The counter moves to its next state.', 'একটি clock pulse দেয়। Counter পরের state-এ যায়।'],
    ['[data-demo="9"] .btn', /^Reset/, 'Goes back to the first state.', 'প্রথম state-এ ফেরে।'],
    ['[data-demo="9"] input', /^Modulus/, 'Type how many states the counter has.', 'Counter-এর কয়টি state হবে, লিখুন।'],
    ['[data-demo="9"] input', 0, 'Slide it to make the clock slower or faster.', 'সরিয়ে clock ধীর বা দ্রুত করুন।'],
    ['[data-demo="10"] button', /^Shift register/, 'Shows a register that can move its bits left and right.', 'এমন register দেখায়, যা তার bit বামে আর ডানে সরাতে পারে।'],
    ['[data-demo="10"] button', /^Register transfer/, 'Shows how data moves from one register to another.', 'এক register থেকে অন্যটিতে data কীভাবে যায়, তা দেখায়।'],
    ['[data-demo="10"] button', /^Hold/, 'The register keeps its bits at the next clock pulse.', 'পরের clock pulse-এ register তার bit ধরে রাখে।'],
    ['[data-demo="10"] button', /^Parallel load/, 'All bits are loaded together at the next clock pulse.', 'পরের clock pulse-এ সব bit একসঙ্গে বসে।'],
    ['[data-demo="10"] button', /^Shift (left|right)/, 'Every bit moves one place to the {1} at the next clock pulse.', 'পরের clock pulse-এ প্রতিটি bit এক ঘর সরে যায় ({n})।'],
    ['[data-demo="10"] button', /^Clear/, 'Every bit becomes 0 at the next clock pulse.', 'পরের clock pulse-এ সব bit 0 হয়।'],
    ['[data-demo="10"] button', /^Clock pulse/, 'Gives one clock pulse. The register does what you chose.', 'একটি clock pulse দেয়। Register তখন বেছে নেওয়া কাজটি করে।'],
    ['[data-demo="10"] button', /^Execute/, 'Does the chosen transfer, in one clock pulse.', 'বেছে নেওয়া transfer-টি এক clock pulse-এ করে।'],
    ['[data-demo="10"] button', /^Reset/, 'Sets the register back to its start.', 'Register-কে শুরুর অবস্থায় ফেরায়।'],
    ['[data-demo="10"] select', 0, 'Choose which transfer to do.', 'কোন transfer করবেন, বেছে নিন।'],
    ['[data-demo="10"] .bit.ro', 0, 'A stored bit. It changes only at a clock pulse.', 'জমা রাখা একটি bit। এটি শুধু clock pulse-এ বদলায়।'],
    ['[data-demo="11"] [role="tab"]', /^Read and write/, 'Shows how a word is read from the memory and written to it.', 'Memory থেকে word কীভাবে পড়া আর লেখা হয়, তা দেখায়।'],
    ['[data-demo="11"] [role="tab"]', /^Capacity/, 'Works out how many bits a memory holds.', 'একটি memory-তে কত bit ধরে, তা হিসাব করে।'],
    ['[data-demo="11"] [role="tab"]', /^Parity/, 'Shows how one extra bit finds an error.', 'একটি বাড়তি bit কীভাবে ভুল ধরে, তা দেখায়।'],
    ['[data-demo="11"] [role="tab"]', /Hamming/, 'Shows how check bits find the wrong bit, so it can be corrected.', 'Check bit কীভাবে ভুল bit-টি খুঁজে দেয়, যাতে তা ঠিক করা যায়, তা দেখায়।'],
    ['[data-demo="11"] button', /^Read/, 'Chooses reading: the word at the address goes to the output.', 'পড়া বেছে নেয়: address-এর word-টি output-এ যায়।'],
    ['[data-demo="11"] button', /^Write/, 'Chooses writing: the data bits are stored at the address.', 'লেখা বেছে নেয়: data bit-গুলো address-এ জমা হয়।'],
    ['[data-demo="11"] button', /^Execute/, 'Does the read or the write now.', 'পড়া বা লেখার কাজটি এখনই করে।'],
    ['[data-demo="11"] button', /^Remove errors/, 'Puts the correct word back, so you can try another error.', 'ঠিক word-টি ফিরিয়ে আনে, যাতে আরেকটি ভুল দিয়ে দেখা যায়।'],
    ['[data-demo="11"] .seg button', /^1$/, 'Makes each word 1 bit long.', 'প্রতিটি word 1 bit-এর করে।'],
    ['[data-demo="11"] .seg button', 0, 'Makes each word {n} bits long.', 'প্রতিটি word {n} bit-এর করে।'],
    ['[data-demo="11"] input', 0, 'Slide it to change the number of address lines.', 'সরিয়ে address line-এর সংখ্যা বদলান।'],
    ['[data-demo="11"] select', /^Chip/, 'Choose the size of the chips you have.', 'আপনার কাছে যে chip আছে, তার আকার বেছে নিন।'],
    ['[data-demo="11"] select', 0, 'Choose the size of the memory you want to build.', 'যে memory বানাতে চান, তার আকার বেছে নিন।'],
    ['[data-demo="12"] [role="tab"]', /^ROM/, 'Shows a ROM. You can change every stored bit.', 'একটি ROM দেখায়। জমা রাখা প্রতিটি bit বদলানো যায়।'],
    ['[data-demo="12"] [role="tab"]', 0, 'Shows an array of AND and OR gates that you can program.', 'AND আর OR gate-এর একটি array দেখায়, যা program করা যায়।'],
    ['[data-demo="12"] button', /^PLA/, 'PLA: you can program both the AND part and the OR part.', 'PLA: AND আর OR দুটি অংশই program করা যায়।'],
    ['[data-demo="12"] button', /^PAL/, 'PAL: you can program only the AND part. The OR part is fixed.', 'PAL: শুধু AND অংশ program করা যায়। OR অংশ স্থির।'],
    ['[data-demo="12"] button.fix', 0, 'In a PAL this connection is fixed, so it cannot be changed.', 'PAL-এ এই সংযোগটি স্থির, তাই বদলানো যায় না।'],
    ['[data-demo="12"] button', /^(P\d) uses (.+)/, 'Connects {2} to the product term {1}, or takes it off.', '{1} product term-এ {2} জোড়ে বা খোলে।'],
    ['[data-demo="12"] button', /^(F\d) includes (P\d)/, 'Connects {2} to the output {1}, or takes it off.', '{1} output-এ {2} জোড়ে বা খোলে।'],
    ['[data-demo="12"] button', /^Word (\d) bit (\d)/, 'Click to change this stored bit between 0 and 1.', 'Click করলে এই জমা রাখা bit 0 আর 1-এর মধ্যে বদলায়।'],
    ['[data-demo="12"] button', /^Full adder/, 'Stores the truth table of a full adder in the ROM.', 'ROM-এ full adder-এর truth table রাখে।'],
    ['[data-demo="12"] button', /^Squares/, 'Stores the square of every address in the ROM.', 'ROM-এ প্রতিটি address-এর বর্গ রাখে।'],
    ['[data-demo="12"] button', /^Load/, 'Programs the array with this example.', 'এই উদাহরণ দিয়ে array-টি program করে।'],
    ['[data-demo="12"] button', /^Clear all/, 'Removes all the connections.', 'সব সংযোগ সরিয়ে দেয়।'],
    ['[data-demo="12"] button', /^Clear/, 'Sets every stored bit to 0.', 'জমা রাখা সব bit 0 করে।'],
    ['[data-demo="13"] [role="tab"]', /ALU/, 'Shows a small calculator for 4-bit numbers.', '4-bit সংখ্যার একটি ছোট calculator দেখায়।'],
    ['[data-demo="13"] [role="tab"]', /Traffic/, 'Shows a traffic light that is run by a state machine.', 'State machine দিয়ে চলা একটি traffic light দেখায়।'],
    ['[data-demo="13"] [role="tab"]', /lock/i, 'Shows a lock that opens only with the right code.', 'এমন lock দেখায়, যা শুধু ঠিক code দিলে খোলে।'],
    ['[data-demo="13"] select', 0, 'Choose what the ALU does with A and B.', 'ALU A আর B দিয়ে কী করবে, বেছে নিন।'],
    ['[data-demo="13"] button', /^Clock tick/, 'Moves the traffic light on by one clock tick.', 'Traffic light এক clock tick এগোয়।'],
    ['[data-demo="13"] button', /^Run/, 'Lets the traffic light run by itself.', 'Traffic light নিজে নিজে চলে।'],
    ['[data-demo="13"] button', /^Pause/, 'Stops the traffic light.', 'Traffic light থামায়।'],
    ['[data-demo="13"] button', /^Reset/, 'Starts the traffic light from the beginning.', 'Traffic light প্রথম থেকে শুরু করে।'],
    ['[data-demo="13"] .keypad button', 0, 'Enters a {n} into the lock.', 'Lock-এ একটি {n} দেয়।'],
    ['[data-demo="13"] button', /^Lock again/, 'Locks it again, so you can try the code once more.', 'আবার lock করে, যাতে code-টি আরেকবার দেওয়া যায়।'],
    ['[data-demo="13"] .seg button', 0, 'Makes {n} the secret code of the lock.', '{n}-কে lock-এর গোপন code বানায়।'],
    ['[data-demo^="ex2k"] .seg button', 0, 'Shows how the K-map of {n} is filled from the table.', 'Table থেকে {n}-এর K-map কীভাবে ভরা হয়, তা দেখায়।'],
    ['.rl-toggle', 0, 'Click to change this. The gate shows what follows from it.', 'Click করে এটি বদলান। এতে কী হয়, gate তা দেখায়।'],

    /* ---------- games ---------- */
    ['.gm-tool', /How to play/, 'Shows the rules of this game.', 'এই game-এর নিয়ম দেখায়।'],
    ['.gm-tool', /^Exit/, 'Leaves the full screen and goes back to the page.', 'পুরো পর্দা থেকে বের হয়ে page-এ ফেরে।'],
    ['.gm-tool', 0, 'Plays the game on the full screen.', 'পুরো পর্দায় game চালায়।'],
    ['.gm-help .btn', 0, 'Closes the rules, so you can play.', 'নিয়ম বন্ধ করে, যাতে খেলা যায়।'],
    ['.gcard', 0, 'Starts this game on the full screen.', 'এই game পুরো পর্দায় শুরু করে।'],
    ['.bs-sw', /worth (\d+)/, 'Switches this bit on or off. It is worth {1} when it is on.', 'এই bit চালু বা বন্ধ করে। চালু থাকলে এর মান {1}।'],
    ['[data-demo="bit-switch"] .seg button', 0, 'Plays with {n}.', '{n} দিয়ে খেলায়।'],
    ['.qg-opt', 0, 'Chooses this answer. The keys 1 to 4 work too.', 'এই উত্তরটি বেছে নেয়। 1 থেকে 4 চাপলেও হয়।'],
    ['.cc-bit.c', 0, 'Click to set this carry to 0 or 1.', 'Click করে এই carry 0 বা 1 করুন।'],
    ['.cc-bit', 0, 'Click to set this sum bit to 0 or 1.', 'Click করে এই sum bit 0 বা 1 করুন।'],
    ['.dk-tok', 0, 'Drag this card to its place. Or click it, and then click the place.', 'কার্ডটি টেনে তার জায়গায় নিন। অথবা এতে click করে তারপর জায়গায় click করুন।'],
    ['.dk-slot', 0, 'Drop a card here. Or click a card first, and then click here.', 'এখানে একটি কার্ড ছাড়ুন। অথবা আগে কার্ডে, তারপর এখানে click করুন।'],
    ['.hf-bit.fixed', 0, 'A data bit. It is given, so it does not change.', 'একটি data bit। এটি দেওয়া আছে, তাই বদলায় না।'],
    ['.hf-bit', 0, 'Click to change this bit between 0 and 1.', 'Click করলে এই bit 0 আর 1-এর মধ্যে বদলায়।'],
    ['.btn', /^There is no error/, 'Choose this if all the checks are 0.', 'সব check 0 হলে এটি বেছে নিন।'],
    ['.kg-cell', 0, 'Click to put this cell in your group, or to take it out.', 'Click করে এই cell আপনার group-এ নিন বা বাদ দিন।'],
    ['.kg-chip', 0, 'Removes this group.', 'এই group সরিয়ে দেয়।'],
    ['.btn', /^Make group/, 'Makes a group from the cells you selected.', 'বেছে নেওয়া cell-গুলো দিয়ে একটি group বানায়।'],
    ['.btn', /^Clear selection/, 'Lets go of the selected cells.', 'বেছে নেওয়া cell-গুলো ছেড়ে দেয়।'],
    ['.rb-x', /connect (m\d+) to (F\d)/, 'Connects {1} to {2}, or takes it off.', '{1}-কে {2}-এর সাথে জোড়ে বা খোলে।'],
    ['.sp-op', /Rotate/, 'Moves every bit one place. The bit that falls out comes back at the other end.', 'প্রতিটি bit এক ঘর সরায়। যে bit বেরিয়ে যায়, সেটি অন্য পাশে ফিরে আসে।'],
    ['.sp-op', /in (\d)/, 'Moves every bit one place, and puts a {1} in the empty place.', 'প্রতিটি bit এক ঘর সরায়, আর ফাঁকা ঘরে {1} বসায়।'],
    ['.btn', /Undo/, 'Takes back your last move.', 'শেষ চালটি ফিরিয়ে নেয়।'],
    ['.wd-hit', 0, 'Click to set Q high or low after this clock edge.', 'এই clock edge-এর পরে Q উঁচু না নিচু হবে, click করে ঠিক করুন।'],
    ['.btn', /Run ALU/, 'Runs the operation you set, and shows the result.', 'আপনার ঠিক করা operation চালিয়ে ফল দেখায়।'],
    ['[data-demo="alu-switch"] .tsw', 0, 'Changes one bit of the op code. The table shows what it selects.', 'Op code-এর একটি bit বদলায়। কোন কাজটি বেছে নেওয়া হলো, table তা দেখায়।'],
    ['.btn', /^Next (round )?▶|^Next round/, 'Goes to the next round.', 'পরের round-এ যায়।'],
    ['.btn', /^(New game|Play again)/, 'Starts the game again with new questions.', 'নতুন প্রশ্ন দিয়ে game আবার শুরু করে।'],
    ['.btn', /^Show the answer/, 'Shows the answer to this round.', 'এই round-এর উত্তর দেখায়।'],

    /* ---------- quiz, practice and other pages ---------- */
    ['.qopt', 0, 'Chooses this answer. You see at once if it is right, and why.', 'এই উত্তরটি বেছে নেয়। ঠিক কি না, আর কেন, সঙ্গে সঙ্গে দেখা যায়।'],
    ['.btn', /^Next question/, 'Shows the next question.', 'পরের প্রশ্ন দেখায়।'],
    ['.btn', /^See score/, 'Shows how many answers were right.', 'কয়টি উত্তর ঠিক হয়েছে, তা দেখায়।'],
    ['.btn', /^Try again/, 'Starts the quiz again from the first question.', 'প্রথম প্রশ্ন থেকে quiz আবার শুরু করে।'],
    ['.btn', /^New question/, 'Gives you another question of the same kind.', 'একই ধরনের আরেকটি প্রশ্ন দেয়।'],
    ['.btn', /^Check/, 'Checks your answer.', 'আপনার উত্তর যাচাই করে।'],
    ['.btn', /^Show answer/, 'Shows the answer to this question.', 'এই প্রশ্নের উত্তর দেখায়।'],
    ['.demo .seg button', /^(8-bit 2's complement|BCD|Base conversion|Counter size|Flip-flop next state|Gray code|Memory capacity|Simplify a function)$/, 'Gives you questions about this: {n}.', 'এই বিষয়ে প্রশ্ন দেয়: {n}।'],
    ['input', /^Your answer/, 'Type your answer here, and press Enter to check it.', 'এখানে উত্তর লিখুন, আর যাচাই করতে Enter চাপুন।'],
    ['input', /^Search the reference/, 'Type a word to find it on this page.', 'এই page-এ কিছু খুঁজতে শব্দটি লিখুন।'],
    ['summary', /truth table/, 'Opens or closes the truth table.', 'Truth table খোলে বা বন্ধ করে।'],
    ['summary', /answer|solution/i, 'Opens or closes the answer. Try it yourself first.', 'উত্তর খোলে বা বন্ধ করে। আগে নিজে চেষ্টা করুন।'],
    ['summary', /^\d+\. /, 'Opens or closes this chapter’s part.', 'এই chapter-এর অংশটি খোলে বা বন্ধ করে।'],
    ['summary', 0, 'Opens or closes this explanation.', 'এই ব্যাখ্যা খোলে বা বন্ধ করে।'],
    ['input[type="checkbox"]', 0, 'Tick this step when it is done. The tick is saved in this browser.', 'ধাপটি শেষ হলে টিক দিন। টিকটি এই browser-এ জমা থাকে।'],

    /* ---------- help, feedback, rating ---------- */
    ['.fb-x,.hd .x', 0, 'Closes this window.', 'এই window বন্ধ করে।'],
    ['.fb-cancel', 0, 'Closes the form without sending anything.', 'কিছু না পাঠিয়ে form বন্ধ করে।'],
    ['.fb-send', 0, 'Sends your message.', 'আপনার বার্তা পাঠায়।'],
    ['#fb-kind', 0, 'Choose what your message is about.', 'বার্তাটি কী নিয়ে, বেছে নিন।'],
    ['#fb-msg', 0, 'Write your message here.', 'এখানে আপনার বার্তা লিখুন।'],
    ['#fb-email', 0, 'Write your email only if you want a reply.', 'উত্তর চাইলে তবেই email লিখুন।'],
    ['.rt-star', 0, 'Gives this many stars.', 'এতগুলো star দেয়।'],
    ['.rt-later', 0, 'Closes this and asks again another day.', 'এটি বন্ধ করে; অন্য দিন আবার জিজ্ঞেস করে।'],
    ['.rt-never', 0, 'Closes this and does not ask again.', 'এটি বন্ধ করে; আর জিজ্ঞেস করে না।'],
    ['.rt-send', 0, 'Sends your rating.', 'আপনার rating পাঠায়।'],

    /* ---------- general ---------- */
    ['.tsw', /CLK/, 'Click to change the clock between 0 and 1.', 'Click করলে clock 0 আর 1-এর মধ্যে বদলায়।'],
    ['.tsw,[role="switch"]', 0, 'Click to change this input between 0 and 1.', 'Click করলে এই input 0 আর 1-এর মধ্যে বদলায়।'],
    ['.bit', 0, 'Click to change this bit between 0 and 1.', 'Click করলে এই bit 0 আর 1-এর মধ্যে বদলায়।'],
    ['[role="tab"]', 0, 'Shows this part: {n}.', 'এই অংশটি দেখায়: {n}।'],
    ['.btn', /^Reset/, 'Starts again from the beginning.', 'প্রথম থেকে আবার শুরু করে।'],
    ['button', /^Close/, 'Closes this.', 'এটি বন্ধ করে।']
  ];

  var SEL = 'button,summary,select,input:not([type=hidden]):not(.fb-hp),textarea,[role=button],[role=switch],[role=tab],[role=radio],[role=menuitem],[data-btip],' +
    'a.btn,a.bk-link,a.bk-home,a.bk-slno,a.al,a.toolcard,.topnav a,.fsel-c,.anno-fade,.gw-t tbody tr,.comp[data-t]';
  var bn = function () { return document.documentElement.getAttribute('data-lang') === 'bn'; };
  var clean = function (s) { return (s || '').replace(/\s+/g, ' ').trim(); };
  var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };

  /* the English text of an element, also while the page is shown in Bengali (lang.js keeps the original nodes) */
  function enText(n) {
    if (n.nodeType === 3) return n.nodeValue;
    if (n.nodeType !== 1 || n.classList.contains('nd-sr')) return '';
    var o = n.classList.contains('i18n') && window.I18N_ORIG && window.I18N_ORIG(n);
    return (o || Array.prototype.slice.call(n.childNodes)).map(enText).join('');
  }
  function label(el) {
    var t = el.getAttribute('data-bk-t') || el.getAttribute('aria-label') || '';
    if (!t || (el.matches('.btn,.seg button,summary') && clean(el.textContent).length > 1)) t = enText(el) || t;
    if (!clean(t) && el.closest('label')) t = enText(el.closest('label'));
    return clean(t || el.getAttribute('title') || '');
  }
  function shown(el, en) {
    var t = clean(el.textContent);
    if (!t) t = clean(el.getAttribute('aria-label')) || en;
    return t.replace(/^\d · /, '').replace(/^[◀▶\s]+|[◀▶\s]+$/g, '');
  }
  /* → { en, bn, i } for a button, or null */
  function find(el) {
    if (el.hasAttribute('data-btip')) return { en: el.getAttribute('data-btip'), bn: el.getAttribute('data-btip-bn') || el.getAttribute('data-btip'), i: -1 };
    var t = label(el);
    for (var i = 0; i < R.length; i++) {
      var r = R[i];
      if (!el.matches(r[0])) continue;
      var m = r[1] ? r[1].exec(t) : null;
      if (r[1] && !m) continue;
      var fill = function (s) { return s.replace(/\{(\w)(-1)?\}/g, function (_, k, d) { return k === 'n' ? shown(el, t) : k === 'l' ? shown(el, t).toLowerCase() : !m ? '' : d ? String(m[+k] - 1) : m[+k]; }); };
      return { en: fill(r[2]), bn: fill(r[3]), i: i };
    }
    return null;
  }

  var box = null, timer = 0, cur = null, held = null, press = null;
  function bubble() {
    if (!box) {
      box = document.createElement('div'); box.className = 'btip'; box.id = 'btip'; box.setAttribute('role', 'tooltip'); box.setAttribute('data-no-i18n', '');
      if (box.showPopover) box.setAttribute('popover', 'manual');   /* the top layer: also above a dialog and in full screen */
      document.body.appendChild(box);
    }
    if (!box.showPopover) { var host = document.fullscreenElement || document.body; if (box.parentNode !== host) host.appendChild(box); }
    return box;
  }
  /* above, below, right or left of the button: the place that hides the fewest other buttons */
  function place(b, el) {
    var r = el.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, W = innerWidth, H = innerHeight, G = 12, best = null;
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2, fitX = function (x) { return Math.max(8, Math.min(W - w - 8, x)); }, fitY = function (y) { return Math.max(8, Math.min(H - h - 8, y)); };
    var near = Array.prototype.map.call(document.querySelectorAll(SEL), function (o) { return o === el || el.contains(o) || o.contains(el) ? null : o.getBoundingClientRect(); }).filter(function (o) { return o && o.width && o.bottom > 0 && o.top < H && o.right > 0 && o.left < W; });
    [['up', fitX(cx - w / 2), r.top - h - G], ['down', fitX(cx - w / 2), r.bottom + G], ['right', r.right + G, fitY(cy - h / 2)], ['left', r.left - w - G, fitY(cy - h / 2)]].forEach(function (c, k) {
      var x = c[1], y = c[2];
      if (x < 4 || y < 4 || x + w > W - 4 || y + h > H - 4) return;
      var hide = near.reduce(function (s, o) { return s + Math.max(0, Math.min(x + w, o.right) - Math.max(x, o.left)) * Math.max(0, Math.min(y + h, o.bottom) - Math.max(y, o.top)); }, 0) + k;
      if (!best || hide < best.hide) best = { side: c[0], x: x, y: y, hide: hide };
    });
    if (!best) best = { side: 'none', x: fitX(cx - w / 2), y: r.top > H / 2 ? 8 : H - h - 8 };
    b.setAttribute('data-side', best.side); b.style.left = best.x + 'px'; b.style.top = best.y + 'px';
    b.style.setProperty('--ax', Math.max(14, Math.min(w - 14, cx - best.x)) + 'px'); b.style.setProperty('--ay', Math.max(14, Math.min(h - 14, cy - best.y)) + 'px');
  }
  function show(el) {
    if (!el.isConnected) return;
    var f = find(el); if (!f) return;
    var b = bubble(), isBn = bn(), name = '';
    /* a button that is only an icon also shows its name */
    if ((el.hasAttribute('data-bk-tip') || !clean(el.textContent)) && !el.matches('input,select,textarea,.xsw,.wd-hit')) name = clean(el.getAttribute('data-bk-tip') || el.getAttribute('aria-label')).replace(/ \(new\)$/, '').split(/: | \(/)[0];
    b.lang = isBn ? 'bn' : 'en';
    b.innerHTML = (name && !/^Colour/.test(name) && (!isBn || /[\u0980-\u09FF]/.test(name)) ? '<b>' + esc(name) + '</b>' : '') + '<span>' + esc(isBn ? f.bn : f.en) + '</span>';
    if (window.SUBS) window.SUBS.on(b);
    if (b.showPopover && !b.matches(':popover-open')) b.showPopover();
    b.style.left = b.style.top = '0px';
    place(b, el); b.classList.add('on'); el.classList.add('btip-on');
    if (window.LV && window.LV.seen && document.querySelector('[data-new="btntips"].nd-on')) window.LV.seen('btntips');
  }
  /* the browser's own title box would come up as well: keep the title aside while the mouse is on the button */
  function stash(el) { var t = el.getAttribute('title'); if (t == null) return; held = [el, t]; el.removeAttribute('title'); if (!el.hasAttribute('aria-label') && !clean(el.textContent)) el.setAttribute('aria-label', t); }
  function hide(keep) {
    clearTimeout(timer); timer = 0;
    if (box && box.classList.contains('on')) { box.classList.remove('on'); if (box.showPopover) try { box.hidePopover(); } catch (e) { /* already closed */ } }
    if (cur) cur.classList.remove('btip-on');
    if (keep) return;
    if (held) { if (!held[0].hasAttribute('title') && !held[0].hasAttribute('data-bk-tip')) held[0].setAttribute('title', held[1]); held = null; }
    cur = null;
  }
  function target(e) {
    var t = e.target; if (!t || !t.closest) return null;
    var el = t.closest(SEL);
    if (!el) { var l = t.closest('label'); el = l && l.control && l.control.matches(SEL) ? l.control : null; }
    if (el && el.matches('.comp') && !/^(SWITCH|CLOCK|BUTTON)$/.test(el.getAttribute('data-t'))) return null;
    if (el && el.matches('input') && el.closest('.fsel-c,.anno-fade')) el = el.closest('.fsel-c,.anno-fade');
    return el;
  }
  function arm(el) { hide(); cur = el; stash(el); timer = setTimeout(function () { if (cur === el) show(el); }, DELAY); }
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') return;
    var el = target(e);
    if (el === cur) return;
    /* a press often draws the button anew: the mouse has not moved, so that is not a new visit */
    if (press && Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) < 8) return;
    press = null;
    if (el) arm(el); else hide();
  });
  document.documentElement.addEventListener('pointerleave', function () { hide(); });
  document.addEventListener('focusin', function (e) { var el = target(e); if (el && el !== cur && e.target.matches(':focus-visible') && !e.target.matches('input,textarea,select')) arm(el); });
  document.addEventListener('focusout', function () { hide(); });
  /* once the button is pressed, its explanation is not needed any more (until the mouse comes back) */
  document.addEventListener('pointerdown', function (e) { press = { x: e.clientX, y: e.clientY }; hide(true); }, true);
  document.addEventListener('keydown', function (e) { if (e.key !== 'Tab') hide(true); }, true);
  addEventListener('scroll', function () { hide(true); }, true);
  addEventListener('resize', function () { hide(); });
  addEventListener('hashchange', function () { hide(); });
  /* the red "new" dot (levels.js) sits on the Help button until the first explanation has been read */
  function news() { var h = document.getElementById('btn-help'); if (h && window.LV && window.LV.paintNew) { h.setAttribute('data-new', 'btntips'); window.LV.paintNew(); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', news); else news();
  window.BTNTIPS = { find: find, label: label, SEL: SEL, rules: R, show: show, hide: hide };
})();
