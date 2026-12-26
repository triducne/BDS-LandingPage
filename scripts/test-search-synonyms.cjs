const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  const module = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync('js/search-synonyms.js')).toString('base64'));
  const {score, consultationIntent, leadAliases} = module;
  const pairs = [
    ['Nhận bảng giá Arcadia At Lavila', 'đăng ký'], ['Nhận thông tin Noble Crystal Riverside','TƯ VẤN'],
    ['NHẬN BẢNG GIÁ KHẢI HOÀN PRIME', 'dang ki'], ['Vị trí Arcadia', 'dia chi Arcadia'],
    ['Mặt bằng căn hộ 2PN', 'layout 2PN'], ['Tiến độ xây dựng', 'tinh hinh thi cong'],
    ['Chính sách thanh toán','lich thanh toan'], ['Hồ sơ pháp lý', 'giấy tờ pháp lý'],
    ['Căn hộ mẫu', 'nha mau'], ['Chủ đầu tư', 'CDT'], ['Metro số 4', 'tau dien so 4'],
    ['Quốc lộ 50','QL 50'], ['Đường vành đai 3', 'vanh dai 3']
  ];
  for (const [text,q] of pairs) assert(score(text,q)>0, text+' / '+q);
  assert.equal(score('Mặt bằng Arcadia','pháp lý'),0);
  assert.equal(score('Vị trí Arcadia','đăng ký'),0);
  assert.equal(score('Dòng tiền cho thuê','lịch thanh toán'),0);
  assert.equal(score('Bảng giá Arcadia','đăng ký'),0);
  assert.equal(score('Tiến độ xây dựng','lịch thanh toán'),0);
  assert.equal(score('Nhận bảng giá Arcadia','đăng ký Khải Hoàn Prime'),0);
  assert(score('Nhận bảng giá Arcadia '+leadAliases,'đăng ký Arcadia')>0);
  assert(consultationIntent('Đăng')); assert(consultationIntent('tu van Arcadia'));
  assert(!consultationIntent('bảng giá'));assert(!consultationIntent('mặt bằng'));
  assert(score('Pháp lý Arcadia','Pháp lý Arcadia')>score('Hồ sơ pháp lý Arcadia','Giấy tờ Arcadia'));
  for(const filename of fs.readdirSync('.').filter(x=>x.endsWith('.html'))){
    const text=fs.readFileSync(filename,'utf8');
    if(!text.includes('project-jump.js'))continue;
    const formIndex=text.search(/<form[^>]*id="leadForm"/i);
    assert(formIndex>=0,filename);
    const preceding=text.slice(0,formIndex);
    const heading=[...preceding.matchAll(/<h2[^>]*>([^<]*)<\/h2>/gi)].at(-1)?.[1]?.trim();
    assert(heading,filename);
    assert(score(heading+' '+leadAliases,'đăng ký')>0,filename);
    assert(text.includes('project-jump.js?v=20261226-synonyms'),filename);
    console.log(filename+': '+heading);
  }
  console.log('PASS: local search synonym cases, relevant/irrelevant queries, project-form targets, cache version.');
})().catch(e=>{console.error(e);process.exit(1)});
