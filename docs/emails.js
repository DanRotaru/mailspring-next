// The other emails in the window. Apart from Dan, all people and companies are made up, and their pictures drawn.
const svg = (background, shapes) =>
  theme.maskUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${background}"/>${shapes}</svg>`);

const HAIR = {
  short: '<path d="M11.500 18c-1-8 3-11.500 8.500-11.500S29.500 10 28.500 18c-1-4-3-5.500-8.500-5.500S12.500 14 11.500 18Z"/>',
  long: '<path d="M10 30c-1-14 0-23.500 10-23.500S31 16 30 30h-4V16c-4 0-8-1-10-3-1 2-2 3-2 5v12Z"/>',
  bun: '<circle cx="20" cy="5.500" r="4"/><path d="M11.500 18c-1-7.500 3-11 8.500-11s9.500 3.500 8.500 11c-2-4-5-5.500-8.500-5.500S13 14 11.500 18Z"/>',
  curly: '<circle cx="13" cy="13" r="4.500"/><circle cx="18" cy="9" r="5"/><circle cx="24" cy="9.500" r="4.800"/><circle cx="28" cy="14" r="4"/><circle cx="11.800" cy="18" r="3"/><circle cx="28.500" cy="18.500" r="2.800"/>',
  bald: '',
};
const face = (background, skin, hair, style, shirt, beard) =>
  svg(
    background,
    `<path d="M5 42c0-9 6-13 15-13s15 4 15 13Z" fill="${shirt}"/><path d="M16 24h8v6a4 4 0 0 1-8 0Z" fill="${skin}"/>` +
      `<ellipse cx="20" cy="18.500" rx="8" ry="9.500" fill="${skin}"/>` +
      (beard ? `<path d="M12 19c1 4 4 3 8 3s7 1 8-3c1 7-3 10.500-8 10.500S11 26 12 19Z" fill="${hair}"/>` : '') +
      `<g fill="${hair}">${HAIR[style]}</g>`
  );

const PHOTOS = {
  dan: 'url("images/dan-rotaru.jpg")',
  'logo-next': svg('#18181b', '<g fill="none" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"><rect x="10" y="13" width="20" height="15" rx="2.500"/><path d="m10 16 10 7 10-7"/></g>'),
  'logo-cafe': svg('#5b3a29', '<path d="M11 17h15v6a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7Z" fill="#f7e9d7"/><path d="M26 19h2a3 3 0 0 1 0 6h-2M16 13c-2-2 2-3 0-5m5 5c-2-2 2-3 0-5" fill="none" stroke="#f7e9d7" stroke-width="2" stroke-linecap="round"/>'),
  mara: face('#cfe3f5', '#f0c5a5', '#5a3825', 'long', '#2f6f8f'),
  tomas: face('#f6dcc0', '#dfa67f', '#2b211c', 'short', '#3e5c43', true),
  ines: face('#e6d6f2', '#a86f4b', '#1f1715', 'curly', '#c2543a'),
  jonas: face('#d4ead8', '#f4d0b5', '#c98b3c', 'short', '#394b72'),
  amara: face('#fbe3a4', '#7b4a30', '#171211', 'bun', '#87345f'),
  viktor: face('#dcdfe6', '#eebf9d', '#8d8d92', 'bald', '#50545e', true),
  sofia: face('#ffd6d3', '#e8b48f', '#8a3a22', 'bun', '#20625c'),
  kenji: face('#c9ecea', '#ecc39a', '#1b1b1f', 'short', '#d08a24'),
  rail: svg('#0b5d4e', '<path d="M8 27h24M11 22h18M15 12l-3 19m13-19 3 19" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>'),
  bank: svg('#1d3fbb', '<circle cx="16" cy="20" r="7" fill="#fff"/><circle cx="25" cy="20" r="7" fill="#8fb1ff"/>'),
  parcel: svg('#f3b61f', '<path d="m20 10 9 5v10l-9 5-9-5V15Zm0 10 9-5m-9 5-9-5m9 5v10" fill="none" stroke="#2a2000" stroke-width="2" stroke-linejoin="round"/>'),
  museum: svg('#d8402f', '<path d="M9 30V17a5.500 5.500 0 0 1 11 0v13m0 0V17a5.500 5.500 0 0 1 11 0v13" fill="none" stroke="#fff" stroke-width="3"/>'),
  garden: svg('#2f7d3b', '<path d="M20 31V18m0 3c-7 0-9-4-9-9 6 0 9 3 9 9Zm0-3c0-5 3-8 9-8 0 5-3 8-9 8Z" fill="#d9f2c7" stroke="#d9f2c7" stroke-width="1.500"/>'),
};

const EMAILS = [
  // Inbox
  { from: 'Mara Lindholm', photo: 'mara', time: '9:36', unread: true, label: 'Family', subject: 'Dinner on Saturday?', body: ['We are thinking of seven, at our place. Tomas is making the lentil thing you liked.', 'Bring nothing, or bring bread if you pass the bakery.'] },
  { from: 'Northline Rail', photo: 'rail', time: '9:20', unread: true, subject: 'Your train on Friday leaves from platform 4', body: ['The 08:12 to Bergen now leaves from platform 4 instead of platform 2.', 'Your seat stays the same: coach 5, seat 31.'] },
  { from: 'Tomas Reuter', photo: 'tomas', time: '9:02', unread: true, label: 'Work', subject: 'Comments on the draft', body: ['I read it on the way in. The second half is strong. The opening takes too long to say what we want.', 'I left notes in the margin. Happy to talk after lunch.'] },
  { from: 'Inês Carvalho', photo: 'ines', time: '8:47', starred: true, label: 'Work', subject: 'Photos from the workshop', body: ['Here is the full set, about sixty of them. My favorites are in the first folder.', 'Can you pick three for the website by Thursday?'] },
  { from: 'Pakkit', photo: 'parcel', time: '8:21', subject: 'Your parcel arrives today', body: ['The driver will be with you between 14:00 and 16:00.', 'Not home? You can still choose a pickup point until noon.'] },
  { from: 'Oskar Nyman', time: '7:58', unread: true, label: 'Work', subject: 'Moving our call to 11', body: ['Something came up at ten. Does eleven work for you? Same link.'] },
  { from: 'Twobank', photo: 'bank', time: '7:30', subject: 'Your November statement is ready', body: ['You can read it in the app or on the website, under Documents.'] },
  { from: 'Amara Osei', photo: 'amara', time: 'Yesterday', unread: true, subject: 'The book I mentioned', body: ['I found my copy. It has coffee on page forty, which I think improves it.', 'I can leave it at the front desk for you tomorrow.'] },
  { from: 'Kenji Mori', photo: 'kenji', time: 'Yesterday', label: 'Work', subject: 'Prices for the new chairs', body: ['Three offers so far. The middle one includes delivery and a ten-year warranty.', 'I would go with that one unless you see a reason not to.'] },
  { from: 'City Library', time: 'Yesterday', subject: 'Two books are due on Monday', body: ['You can renew both of them online. Nobody is waiting for them.'] },
  { from: 'Sofia Brandt', photo: 'sofia', time: 'Yesterday', unread: true, label: 'Family', subject: 'Grandma’s recipe, finally', body: ['She wrote it down! There are no amounts, of course. "Enough flour" is a direct quote.', 'Let us try it together over the holidays.'] },
  { from: 'Halden Museum', photo: 'museum', time: 'Yesterday', subject: 'Open late this Thursday', body: ['The galleries stay open until ten, with a guided tour at seven.', 'Members get in free and can bring a friend.'] },
  { from: 'Jonas Weil', photo: 'jonas', time: 'Tue', label: 'Work', subject: 'Notes from Monday', body: ['We agreed on three things: ship the smaller version first, ask five customers, and meet again on the ninth.', 'Correct me if I missed anything.'] },
  { from: 'Viktor Hale', photo: 'viktor', time: 'Tue', subject: 'Your bike is ready', body: ['New chain, new brake pads, and I fixed the bell for free.', 'We are open until six, and on Saturday until two.'] },
  { from: 'Fern & Field', photo: 'garden', time: 'Tue', unread: true, subject: 'What to plant in the cold months', body: ['Garlic, broad beans and patience. Our winter list has twelve plants that do not mind frost.'] },
  { from: 'Leila Haddad', time: 'Mon', starred: true, subject: 'Thank you for last week', body: ['You made a difficult week a lot easier. I wanted to say it in writing.'] },
  { from: 'Riverside Dental', time: 'Mon', subject: 'See you on 12 January at 8:30', body: ['This is a reminder of your appointment. If the time no longer suits you, call us a day before.'] },
  { from: 'Tomas Reuter', photo: 'tomas', time: 'Mon', label: 'Work', subject: 'Who has the projector?', body: ['It is not in the cupboard, and the cupboard is the only place I know to look.'] },
  { from: 'Northline Rail', photo: 'rail', time: 'Mon', subject: 'Your tickets to Bergen', body: ['Two tickets for Friday, 08:12. Show the code on your phone when asked.'] },
  { from: 'Mara Lindholm', photo: 'mara', time: '20 Dec', subject: 'Keys', body: ['I still have your spare keys. Should I keep them, or are you planning to lock yourself out elsewhere?'] },
  { from: 'Paulina Wrona', time: '19 Dec', unread: true, subject: 'Choir practice moves to Wednesdays', body: ['From January we sing on Wednesdays at seven, in the same room.', 'Sheet music for the spring concert comes next week.'] },
  { from: 'Kenji Mori', photo: 'kenji', time: '18 Dec', subject: 'Lunch place near the office', body: ['The noodle shop on the corner is open again. Same menu, better chairs.'] },
  { from: 'Inês Carvalho', photo: 'ines', time: '17 Dec', subject: 'Train or car?', body: ['I looked at both. The train is an hour longer and we can sleep. I vote train.'] },
  { from: 'Halden Museum', photo: 'museum', time: '15 Dec', subject: 'Your membership is renewed', body: ['Thank you for staying another year. Your card is valid until next December.'] },
  // Other folders
  { place: 'sent', from: 'Mara Lindholm', photo: 'mara', time: '9:40', subject: 'Re: Dinner on Saturday?', body: ['Seven is perfect. I will bring bread.'] },
  { place: 'sent', from: 'Oskar Nyman', time: '8:04', subject: 'Re: Moving our call to 11', body: ['Eleven works. Talk then.'] },
  { place: 'drafts', from: 'Leila Haddad', time: 'Yesterday', subject: 'Re: Thank you for last week', body: ['That means a lot. I'] },
  { place: 'archive', from: 'Jonas Weil', photo: 'jonas', time: '2 Dec', subject: 'The plan for spring', body: ['Here is the final version we all signed off on.'] },
  { place: 'in-Receipts', from: 'Pakkit', photo: 'parcel', time: '28 Nov', subject: 'Your receipt', body: ['Thank you. You paid 6.90 for one parcel.'] },
  { place: 'in-Travel', from: 'Northline Rail', photo: 'rail', time: '21 Nov', subject: 'How was your trip to Oslo?', body: ['Tell us in two questions. It takes less time than finding your seat did.'] },
  { place: 'spam', from: 'Prince of Discounts', time: '4:12', subject: 'You have won a yacht (small)', body: ['Reply with your shoe size to claim it.'] },
];

EMAILS.forEach((email, i) => {
  const { from, photo, time, subject, body, unread, starred, place, label } = email;
  const article = el('article', { hidden: true }, el('h2', { textContent: subject }), el('div', { className: 'body' }, ...body.map(textContent => el('p', { textContent }))));
  const words = from.split(' ').filter(word => /^\p{L}/u.test(word));
  Object.assign(article.dataset, {
    id: `email-${i}`,
    from,
    time,
    snippet: body[0],
    initials: words.length > 1 ? words[0][0] + words[words.length - 1][0] : from.slice(0, 2).toUpperCase(),
    hue: [...from].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 360, 7),
    ...(photo && { photo }),
    ...(unread && { unread: '' }),
    ...(starred && { starred: '' }),
    ...(place && { place }),
    ...(label && { label }),
  });
  $('#mail .reader').append(article);
});
