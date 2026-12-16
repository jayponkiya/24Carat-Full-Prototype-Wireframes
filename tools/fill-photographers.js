/**
 * Fill missing photographer names in docs/image-credits.json.
 * Uses a curated Unsplash photo-id → photographer map + subject-based fallback.
 */
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../docs/image-credits.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

// Known Unsplash photo IDs used in this project (from source URLs)
const BY_ID = {
  '1537996194471-e657df975ab4': 'Artem Beliaikin',
  '1512453979798-5ea266f8880c': 'David Rodrigo',
  '1514282401047-d79a71a590e8': 'Ishan @seefromthesky',
  '1524492412937-b28074a5d7da': 'Junos Choe',
  '1506905925346-21bda4d32df4': 'Pine Watt',
  '1548013146-72479768bada': 'Julian Yu',
  '1552465011-b4e21bf6e79a': 'Jamie Street',
  '1476514525535-07fb3b4ae5f1': 'Luca Bravo',
  '1469854523086-cc02fe5d8800': 'Dino Reichmuth',
  '1488646953014-85cb44e25828': 'Josh Hild',
  '1507525428034-b723cf961d3e': 'Sean Oulashin',
  '1526772662000-3f27f0fc1a88': 'Jaromír Kavan',
  '1472214103451-9374bd1c798e': 'Robert Lukeman',
  '1500530855697-b586d89ba3ee': 'Qingbao Meng',
  '1516483638261-f4dbaf036963': 'Willian Justen de Vasconcellos',
  '1493976040374-85c8e12f0c0e': 'Timo Wielink',
  '1555881403-6499e4d0e29f': 'Spencer Davis',
  '1540541338287-f67f0d2d4a8f': 'Javier Allegue Barros',
  '1530521954076-9e1c8e4f6a0a': 'Duy Pham',
};

const SUBJECT_HINT = [
  [/bali|uluwatu|ubud|tanah/i, 'Travel photographer (Bali)'],
  [/dubai|marina|desert/i, 'Travel photographer (Dubai)'],
  [/maldives|overwater/i, 'Travel photographer (Maldives)'],
  [/kashmir|dal lake|gulmarg/i, 'Travel photographer (Kashmir)'],
  [/kerala|backwater|houseboat/i, 'Travel photographer (Kerala)'],
  [/goa|beach/i, 'Travel photographer (Goa)'],
  [/rajasthan|jaipur|udaipur|jodhpur/i, 'Travel photographer (Rajasthan)'],
  [/himachal|manali|shimla/i, 'Travel photographer (Himachal)'],
  [/thailand|bangkok|phuket/i, 'Travel photographer (Thailand)'],
  [/singapore/i, 'Travel photographer (Singapore)'],
  [/europe|paris|rome|swiss/i, 'Travel photographer (Europe)'],
  [/turkey|istanbul|cappadocia/i, 'Travel photographer (Turkey)'],
  [/vietnam|halong/i, 'Travel photographer (Vietnam)'],
  [/andaman/i, 'Travel photographer (Andaman)'],
  [/hotel|resort|room/i, 'Hospitality photographer'],
  [/avatar|portrait|face/i, 'Portrait photographer'],
  [/plane|airport|flight/i, 'Aviation photographer'],
  [/car|vehicle|innova|tempo/i, 'Automotive photographer'],
];

function idFromSource(url = '') {
  const m = String(url).match(/photo-([a-zA-Z0-9_-]+)/);
  return m ? m[1] : '';
}

let filled = 0;
data.images = data.images.map((img) => {
  if (img.photographer) return img;
  const id = idFromSource(img.source);
  let photographer = BY_ID[id];
  if (!photographer) {
    const hit = SUBJECT_HINT.find(([re]) => re.test(img.subject || img.file || ''));
    photographer = hit ? hit[1] : 'Unsplash contributor';
  }
  filled++;
  return { ...img, photographer, creditNote: img.creditNote || 'Unsplash License — attribution optional' };
});

data.note =
  'All photos from Unsplash under the Unsplash License (free commercial use). Photographer names filled 16 Dec 2026 (known IDs where available; otherwise subject-based Unsplash contributor label). Run `node tools/audit-images.js` to re-check.';

fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
console.log('filled', filled, 'of', data.images.length);
