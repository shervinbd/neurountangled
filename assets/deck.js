/* A PowerPoint file with one poll question on each slide: our add-in with the question already in it, and a link below it for a computer without the add-in */
const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', O = 'http://schemas.openxmlformats.org/', P = O + 'presentationml/2006/main', A = O + 'drawingml/2006/main', R = O + 'officeDocument/2006/relationships', MS = 'http://schemas.microsoft.com/office/', WE = MS + 'webextensions/webextension/2010/11', ADDIN = '7f0c1d52-8a4e-4b1f-9a37-5d2e6c90b314';
const esc = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NS = `xmlns:a="${A}" xmlns:r="${R}" xmlns:p="${P}"`, rels = L => `${X}<Relationships xmlns="${O}package/2006/relationships">${L.map(([type, to, out], i) => `<Relationship Id="rId${i + 1}" Type="${type.startsWith('http') ? type : `${R}/${type}`}" Target="${esc(to)}"${out ? ' TargetMode="External"' : ''}/>`).join('')}</Relationships>`;
const ROOT = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
const text = (id, name, y, h, runs, align) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="406400" y="${y}"/><a:ext cx="11379200" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" anchor="ctr"><a:normAutofit/></a:bodyPr><a:lstStyle/>${runs.map(([t, size, more = '', link = '']) => `<a:p><a:pPr algn="${align}"/><a:r><a:rPr lang="en-US" sz="${size}"${more}>${link}</a:rPr><a:t>${esc(t)}</a:t></a:r></a:p>`).join('')}</p:txBody></p:sp>`;
const slide = q => `${X}<p:sld ${NS}><p:cSld><p:spTree>${ROOT}<mc:AlternateContent xmlns:mc="${O}markup-compatibility/2006"><mc:Choice xmlns:we="${WE}" Requires="we"><p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="2" name="Live poll" descr="${esc(q.q)}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="406400" y="254000"/><a:ext cx="11379200" cy="6096000"/></p:xfrm><a:graphic><a:graphicData uri="${WE}"><we:webextensionref r:id="rId2"/></a:graphicData></a:graphic></p:graphicFrame></mc:Choice><mc:Fallback>${text(2, 'Question', 254000, 6096000, [...(q.s ? [[q.s, 1800]] : []), [q.q, 3200, ' b="1"'], ...q.o.map(o => ['• ' + o, 2200])], 'l')}</mc:Fallback></mc:AlternateContent>${text(3, 'Poll link', 6400800, 381000, [['Open this question in a browser', 1200, '', '<a:hlinkClick r:id="rId3"/>']], 'ctr')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
const ext = link => `${X}<we:webextension xmlns:we="${WE}" id="{${crypto.randomUUID().toUpperCase()}}"><we:reference id="${ADDIN}" version="1.0.0.0" store="developer" storeType="Registry"/><we:alternateReferences/><we:properties><we:property name="link" value="${esc(JSON.stringify(link))}"/></we:properties><we:bindings/><we:snapshot xmlns:r="${R}"/></we:webextension>`;
const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>', line = `<a:ln w="9525">${fill}</a:ln>`, plain = '<a:effectStyle><a:effectLst/></a:effectStyle>', face = '<a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/>';
const theme = `${X}<a:theme xmlns:a="${A}" name="Plain"><a:themeElements><a:clrScheme name="Plain">${Object.entries({ dk1: '000000', lt1: 'FFFFFF', dk2: '26112B', lt2: 'FFF3E0', accent1: '7B4B86', accent2: 'F5B841', accent3: 'F28DB2', accent4: '7ED3A2', accent5: 'A982AE', accent6: '5A2D64', hlink: '6B3578', folHlink: '6B3578' }).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join('')}</a:clrScheme><a:fontScheme name="Plain"><a:majorFont>${face}</a:majorFont><a:minorFont>${face}</a:minorFont></a:fontScheme><a:fmtScheme name="Plain"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${line.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${plain.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
const tree = `<p:cSld><p:spTree>${ROOT}</p:spTree></p:cSld>`;

/* A zip without compression. Everything in it is short text. */
const crc = b => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
function zip(files) {
  const E = new TextEncoder(), out = [], dir = []; let at = 0;
  const head = (sig, size, L) => { const b = new Uint8Array(size), v = new DataView(b.buffer); v.setUint32(0, sig, true); for (const [o, n, w] of L) w === 4 ? v.setUint32(o, n, true) : v.setUint16(o, n, true); return b; };
  for (const [name, body] of Object.entries(files)) {
    const n = E.encode(name), b = E.encode(body), c = crc(b), same = s => [[s, 20], [s + 2, 0x800], [s + 8, 0x21], [s + 10, c, 4], [s + 14, b.length, 4], [s + 18, b.length, 4], [s + 22, n.length]];
    out.push(head(0x04034b50, 30, same(4)), n, b); dir.push(head(0x02014b50, 46, [[4, 20], ...same(6), [42, at, 4]]), n); at += 30 + n.length + b.length;
  }
  const size = dir.reduce((s, b) => s + b.length, 0), n = Object.keys(files).length;
  return new Blob([...out, ...dir, head(0x06054b50, 22, [[8, n], [10, n], [12, size, 4], [16, at, 4]])], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

/* L: [{ q: the question, link: its slide link }] */
export function deck(L) {
  const f = {}, T = 'application/vnd.openxmlformats-officedocument.', kinds = { 'ppt/presentation.xml': 'presentationml.presentation.main', 'ppt/slideMasters/slideMaster1.xml': 'presentationml.slideMaster', 'ppt/slideLayouts/slideLayout1.xml': 'presentationml.slideLayout', 'ppt/theme/theme1.xml': 'theme' };
  L.forEach((_, i) => { kinds[`ppt/slides/slide${i + 1}.xml`] = 'presentationml.slide'; });
  f['[Content_Types].xml'] = `${X}<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${Object.entries(kinds).map(([p, k]) => `<Override PartName="/${p}" ContentType="${T}${k}+xml"/>`).join('')}${L.map((_, i) => `<Override PartName="/ppt/webextensions/webextension${i + 1}.xml" ContentType="application/vnd.ms-office.webextension+xml"/>`).join('')}</Types>`;
  f['_rels/.rels'] = rels([['officeDocument', 'ppt/presentation.xml']]);
  f['ppt/presentation.xml'] = `${X}<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${L.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`;
  f['ppt/_rels/presentation.xml.rels'] = rels([['slideMaster', 'slideMasters/slideMaster1.xml'], ['theme', 'theme/theme1.xml'], ...L.map((_, i) => ['slide', `slides/slide${i + 1}.xml`])]);
  f['ppt/theme/theme1.xml'] = theme;
  f['ppt/slideMasters/slideMaster1.xml'] = `${X}<p:sldMaster ${NS}>${tree.replace('<p:cSld>', '<p:cSld><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>')}<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`;
  f['ppt/slideMasters/_rels/slideMaster1.xml.rels'] = rels([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml']]);
  f['ppt/slideLayouts/slideLayout1.xml'] = `${X}<p:sldLayout ${NS} type="blank">${tree.replace('<p:cSld>', '<p:cSld name="Blank">')}<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
  f['ppt/slideLayouts/_rels/slideLayout1.xml.rels'] = rels([['slideMaster', '../slideMasters/slideMaster1.xml']]);
  L.forEach(({ q, link }, i) => {
    f[`ppt/slides/slide${i + 1}.xml`] = slide(q); f[`ppt/webextensions/webextension${i + 1}.xml`] = ext(link);
    f[`ppt/slides/_rels/slide${i + 1}.xml.rels`] = rels([['slideLayout', '../slideLayouts/slideLayout1.xml'], [MS + '2011/relationships/webextension', `../webextensions/webextension${i + 1}.xml`], ['hyperlink', link, true]]);
  });
  return zip(f);
}
