#!/usr/bin/env python3
"""Add Romanian characters to existing Politik fonts, keeping originals intact.
Usage: python tools/patch_politik_romanian.py assets/fonts --output /tmp/romanian-fonts
Requires fonttools. Outputs are generated locally.
"""
import argparse
import copy
import io
import math
from pathlib import Path
from zipfile import ZipFile
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib.tables._k_e_r_n import KernTable_format_0

LETTERS = [
    ('Ă','A','breve','Abreve'), ('ă','a','breve','abreve'),
    ('Ș','S','comma','Scommaaccent'), ('ș','s','comma','scommaaccent'),
    ('Ț','T','comma','Tcommaaccent'), ('ț','t','comma','tcommaaccent'),
    ('Ş','S','cedilla','Scedilla'), ('ş','s','cedilla','scedilla'),
    ('Ţ','T','cedilla','Tcedilla'), ('ţ','t','cedilla','tcedilla'),
]

def bounds(font, name, shear=0):
    glyphs = font.getGlyphSet()
    pen = BoundsPen(glyphs)
    glyphs[name].draw(TransformPen(pen, (1,0,-shear,1,0,0)))
    return pen.bounds

def patch(data):
    f = TTFont(io.BytesIO(data), recalcTimestamp=False)
    cmap = f.getBestCmap()
    order = f.getGlyphOrder()[:]
    shear = math.tan(math.radians(-f['post'].italicAngle))
    additions = {}
    for char, basechar, mark, name in LETTERS:
        if ord(char) in cmap:
            continue
        base = cmap[ord(basechar)]
        if name in order:
            raise ValueError(f'Unmapped glyph already exists: {name}')
        bx0, by0, bx1, by1 = bounds(f, base, shear)
        mx0, my0, mx1, my1 = bounds(f, mark, shear)
        center = (bx0+bx1)/2
        if mark == 'breve':
            scale = 1.0 if basechar.isupper() else .8
            dy = round(by1 + (135 if basechar.isupper() else 105) - scale*my0)
        else:
            scale = .60 if mark == 'comma' else .65
            dy = round(by0 - (70 if mark == 'comma' else 0) - scale*my1)
        dx = round(center - scale*(mx0+mx1)/2 + shear*dy)
        pen = TTGlyphPen(f.getGlyphSet())
        pen.addComponent(base,(1,0,0,1,0,0))
        pen.addComponent(mark,(scale,0,0,scale,dx,dy))
        glyph = pen.glyph()
        f['glyf'][name] = glyph
        order.append(name)
        f.setGlyphOrder(order[:])
        glyph.recalcBounds(f['glyf'])
        f['hmtx'][name] = (f['hmtx'][base][0], glyph.xMin)
        for table in f['cmap'].tables:
            if table.isUnicode() and table.format in (4,12,13):
                table.cmap[ord(char)] = name
        additions[name] = base
    if not additions:
        return data, 0
    variants = {}
    for new, base in additions.items():
        variants.setdefault(base, []).append(new)
    if 'GPOS' in f:
        for lookup in f['GPOS'].table.LookupList.Lookup:
            for sub in lookup.SubTable:
                sub = sub.ExtSubTable if lookup.LookupType == 9 else sub
                if not hasattr(sub,'PairSet') and not hasattr(sub,'ClassDef1'):
                    continue
                if sub.Format == 1:
                    pairs = dict(zip(sub.Coverage.glyphs, sub.PairSet))
                    for pset in pairs.values():
                        original = list(pset.PairValueRecord)
                        for rec in original:
                            for new in variants.get(rec.SecondGlyph, []):
                                dup=copy.deepcopy(rec); dup.SecondGlyph=new
                                pset.PairValueRecord.append(dup)
                        pset.PairValueRecord.sort(key=lambda rec:f.getGlyphID(rec.SecondGlyph))
                        pset.PairValueCount=len(pset.PairValueRecord)
                    for new, base in additions.items():
                        if base in pairs: pairs[new]=copy.deepcopy(pairs[base])
                    sub.Coverage.glyphs=sorted(pairs,key=f.getGlyphID)
                    sub.PairSet=[pairs[g] for g in sub.Coverage.glyphs]
                    sub.PairSetCount=len(sub.PairSet)
                elif sub.Format == 2:
                    for new, base in additions.items():
                        for cd in (sub.ClassDef1,sub.ClassDef2):
                            if base in cd.classDefs: cd.classDefs[new]=cd.classDefs[base]
                        if base in sub.Coverage.glyphs: sub.Coverage.glyphs.append(new)
                    sub.Coverage.glyphs.sort(key=f.getGlyphID)
    if 'kern' in f:
        subtables=[]
        for table in f['kern'].kernTables:
            if table.format != 0 or table.apple:
                subtables.append(table); continue
            pairs=dict(table.kernTable)
            for (left,right), value in list(pairs.items()):
                for l in [left]+variants.get(left,[]):
                    for r in [right]+variants.get(right,[]): pairs.setdefault((l,r),value)
            pairs=sorted(pairs.items(),key=lambda item:(f.getGlyphID(item[0][0]),f.getGlyphID(item[0][1])))
            for i in range(0,len(pairs),10000):
                part=KernTable_format_0(apple=False); part.coverage=table.coverage; part.kernTable=dict(pairs[i:i+10000]); subtables.append(part)
        f['kern'].kernTables=subtables
    g=f['glyf']; os2=f['OS/2']
    os2.usWinAscent=max(os2.usWinAscent, *(g[n].yMax for n in additions))
    os2.usWinDescent=max(os2.usWinDescent, *(-g[n].yMin for n in additions))
    os2.recalcUnicodeRanges(f)
    if 'DSIG' in f: del f['DSIG']
    out=io.BytesIO(); f.save(out); patched=out.getvalue()
    check=TTFont(io.BytesIO(patched)); newmap=check.getBestCmap()
    for char,basechar,mark,name in LETTERS:
        assert ord(char) in newmap
        assert check['hmtx'][newmap[ord(char)]][0]==check['hmtx'][newmap[ord(basechar)]][0]
    for cp, name in cmap.items(): assert newmap[cp]==name
    return patched,len(additions)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path,help='ZIP archive, TTF file or directory of TTFs')
    parser.add_argument('--output',type=Path,default=Path('Politik-Romanian'))
    args=parser.parse_args()
    if args.input.is_dir():
        inputs=[(p.name,p.read_bytes()) for p in sorted(args.input.glob('*.ttf'))]
    elif args.input.suffix.lower()=='.zip':
        with ZipFile(args.input) as z:
            inputs=[(Path(n).name,z.read(n)) for n in z.namelist() if n.lower().endswith('.ttf')]
    else: inputs=[(args.input.name,args.input.read_bytes())]
    if not inputs: parser.error('No TTF files found')
    args.output.mkdir(parents=True,exist_ok=True)
    for name,data in inputs:
        target=args.output/name
        if target.exists(): raise FileExistsError(f'Will not overwrite {target}')
        result,count=patch(data)
        target.write_bytes(result)
        print(f'{name}: {count} Romanian glyphs added; saved to {target}')

if __name__=='__main__': main()
