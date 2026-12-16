const fs = require('fs');
const { PDFParse } = require('pdf-parse');

(async () => {
  const buf = fs.readFileSync('D:/Dipeshbhai/data/24Carat_Pages_and_Flows.pdf');
  const parser = new PDFParse({ data: buf });
  const result = await parser.getText();
  const text = typeof result === 'string' ? result : result.text || JSON.stringify(result).slice(0, 5000);
  fs.writeFileSync('D:/Dipeshbhai/24caratvacations-Prototype/tools/_pdf-text.txt', text);
  console.log('chars', text.length);
  console.log(text.slice(0, 4000));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
