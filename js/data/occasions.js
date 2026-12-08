// Message ideas for the card. The sender can always rewrite them completely.
// Add occasions or lines freely; nothing here goes into links (only the final text does).
'use strict';

const OCCASIONS = [
  { id: 'custom', name: 'Write my own', lines: [] },
  { id: 'birthday', name: 'Birthday', lines: [
    'Happy birthday! Here\u2019s a bouquet that never wilts.',
    'Another year of you \u2014 the world got lucky again.',
    'Wishing you a year as lovely as these flowers.'
  ] },
  { id: 'love', name: 'Love', lines: [
    'Just so you know, you and flowers are an exquisite combination.',
    'You make every ordinary day bloom.',
    'Kinda just wanted to make you smile today.'
  ] },
  { id: 'anniversary', name: 'Anniversary', lines: [
    'Happy anniversary \u2014 I\u2019d pick you again, every time.',
    'Here\u2019s to us, and every year still to come.'
  ] },
  { id: 'thanks', name: 'Thank you', lines: [
    'Thank you for being you. These are for you.',
    'A small bouquet for a big thank you.'
  ] },
  { id: 'sorry', name: 'Sorry', lines: [
    'I\u2019m sorry. I hope these say it better than I did.',
    'A peace offering, with all my heart.'
  ] },
  { id: 'missyou', name: 'Miss you', lines: [
    'Wish I could hand you these in person. Missing you.',
    'Sending flowers until I can send a hug.'
  ] },
  { id: 'congrats', name: 'Congratulations', lines: [
    'Congratulations! You absolutely earned this.',
    'So proud of you \u2014 this calls for flowers.'
  ] },
  { id: 'getwell', name: 'Get well', lines: [
    'Get well soon \u2014 a little colour for your room.',
    'Rest up. These will keep you company.'
  ] },
  { id: 'justbecause', name: 'Just because', lines: [
    'No reason. Just thought you deserved flowers today.',
    'Somebody needs to remind you that flowers are practically your birthright.'
  ] },
  { id: 'diwali', name: 'Diwali', lines: [
    'Happy Diwali! May your home be full of light, sweets and laughter.',
    'Wishing you a bright, beautiful Diwali \u2014 these are to go with the diyas.'
  ] },
  { id: 'rakhi', name: 'Raksha Bandhan', lines: [
    'Happy Raksha Bandhan! Thank you for always having my back.',
    'To my favourite troublemaker \u2014 happy Rakhi, with love.'
  ] },
  { id: 'valentine', name: 'Valentine\u2019s Day', lines: [
    'Happy Valentine\u2019s Day. You\u2019re my favourite person, every day.',
    'Roses are fine, but you\u2019re the best thing in my life.'
  ] },
  { id: 'mothersday', name: 'Mother\u2019s Day', lines: [
    'Happy Mother\u2019s Day, Maa. Thank you for everything, always.',
    'For the one who made every day bloom. Love you, Mom.'
  ] }
];
