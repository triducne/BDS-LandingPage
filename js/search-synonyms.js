/* Shared vocabulary only. Each search supplies its own current-page entries.
 * Never retrieves pages, changes links, or expands the scope of a search. */
export function fold(value) {
    return String(value ?? '').toLowerCase().normalize('NFD')
        .replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}

const families = [
    ['dang ky tu van', 'dang ki tu van', 'dang ky', 'dang ki', 'tu van', 'lien he', 'nhan bang gia', 'nhan thong tin', 'nhan bao gia', 'bao gia', 'nhan gia', 'hoi gia', 'dat lich tu van'],
    ['bang gia', 'gia ban', 'gia can ho', 'gia bat dong san', 'muc gia'],
    ['mat bang', 'layout', 'so do mat bang', 'bo tri can ho', 'thiet ke mat bang'],
    ['vi tri', 'dia chi', 'o dau', 'toa do'],
    ['tien do', 'tinh hinh thi cong', 'tien do xay dung', 'cap nhat xay dung', 'dang xay'],
    ['chinh sach thanh toan', 'phuong an thanh toan', 'lich thanh toan', 'tien do thanh toan', 'phuong thuc thanh toan'],
    ['phap ly', 'ho so phap ly', 'giay to phap ly', 'giay to'],
    ['tien ich', 'tien nghi', 'dich vu noi khu'],
    ['nha mau', 'can ho mau', 'show unit', 'showroom'],
    ['chu dau tu', 'cdt'],
    ['ban giao', 'nhan nha', 'giao nha'],
    ['ho tro vay', 'vay von', 'vay mua nha', 'vay ngan hang'],
    ['ha tang giao thong', 'ket noi giao thong', 'giao thong'],
    ['metro', 'tau dien', 'duong sat do thi'],
    ['quoc lo', 'ql'],
    ['duong vanh dai', 'vanh dai'],
    ['cao toc', 'duong cao toc'],
    ['tin tuc', 'ban tin', 'thong tin moi', 'cap nhat tin tuc'],
];

const phrases = families.flatMap((family, index) => family.map(phrase => ({phrase, token:'zzconcept' + index + 'zz'})))
    .sort((a,b) => b.phrase.length - a.phrase.length);
function canonical(text) {
    let value = ' ' + fold(text) + ' ';
    for (const {phrase, token} of phrases) {
        value = value.replace(new RegExp('(^| )' + phrase + '(?= |$)', 'g'), '$1' + token);
    }
    return value.trim();
}
function allTerms(haystack, query) {
    return query.split(' ').every(term => haystack.split(' ').some(word => word.startsWith(term)));
}

/* Higher scores indicate closer matches; literal matches outrank aliases. */
export function score(text, query) {
    const haystack = fold(text), q = fold(query);
    if (!q || !haystack) return 0;
    if (haystack === q) return 120;
    if (haystack.includes(q)) return 90;
    if (allTerms(haystack, q)) return 70;
    const h = canonical(haystack), c = canonical(q);
    if (h.includes(c)) return 50;
    return allTerms(h, c) ? 35 : 0;
}

export const leadAliases = families[0].join(' ');
export function consultationIntent(query) {
    const q = fold(query);
    return q === 'dang' || canonical(q).split(' ').includes('zzconcept0zz');
}
