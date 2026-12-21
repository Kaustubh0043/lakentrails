import { crc32 } from "node:zlib";
export type Sheet=(string|number)[][];
const safe=(value:string)=>/^[\s\u0000-\u001f\u200b\ufeff]*[=+@\-＝＋－＠]/u.test(value)?"'"+value:value;
export function csv(rows:Sheet){
  return "\ufeff"+rows.map(row=>row.map(x=>typeof x==="number"?x:'"'+safe(x).replaceAll('"','""')+'"').join(",")).join("\r\n");
}
// A single-sheet, uncompressed OOXML archive. Only inline strings and numeric cells.
function archive(parts:Record<string,string>){
  const chunks:Buffer[]=[],index:Buffer[]=[];
  let offset=0;
  for(const [path,xml] of Object.entries(parts)){
    const name=Buffer.from(path),data=Buffer.from(xml);
    const header=Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt16LE(33,12);
    header.writeUInt32LE(crc32(data),14);header.writeUInt32LE(data.length,18);header.writeUInt32LE(data.length,22);
    header.writeUInt16LE(name.length,26);
    const item=Buffer.alloc(46);
    item.writeUInt32LE(0x02014b50);item.writeUInt16LE(20,4);header.copy(item,6,4,30);item.writeUInt32LE(offset,42);
    chunks.push(header,name,data);index.push(item,name);
    offset+=header.length+name.length+data.length;
  }
  const end=Buffer.alloc(22),directory=Buffer.concat(index);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(index.length/2,8);end.writeUInt16LE(index.length/2,10);
  end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
  return new Uint8Array(Buffer.concat([...chunks,directory,end]));
}
function xmlText(value:string){
  return Array.from(safe(value)).filter(c=>{const n=c.codePointAt(0)!;return n>=32&&n!==65534&&n!==65535&&!(n>=55296&&n<=57343)}).join("")
    .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}
export function xlsx(rows:Sheet){
  const ns="http://schemas.openxmlformats.org/";
  const rel=ns+"officeDocument/2006/relationships";
  const link=(kind:string,target:string)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+kind+'" Target="'+target+'"/></Relationships>';
  const sheet=rows.map(row=>"<row>"+row.map(value=>typeof value==="number"?'<c><v>'+value+'</v></c>':'<c t="inlineStr"><is><t xml:space="preserve">'+xmlText(value)+'</t></is></c>').join("")+"</row>").join("");
  const main=ns+"spreadsheetml/2006/main";
  return archive({
    "[Content_Types].xml":'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    "_rels/.rels":link("officeDocument","xl/workbook.xml"),
    "xl/workbook.xml":'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels":link("worksheet","worksheets/sheet1.xml"),
    "xl/worksheets/sheet1.xml":'<worksheet xmlns="'+main+'"><sheetData>'+sheet+'</sheetData></worksheet>',
  });
}
