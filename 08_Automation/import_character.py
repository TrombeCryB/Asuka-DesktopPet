"""Build the local, untracked desktop character pack from an extracted folder."""
from pathlib import Path
import collections, json, shutil, subprocess, math, re, sys, array

root = Path(__file__).resolve().parents[1]
public = root/'07_Desktop_App/public'
out = public/'character'
out.mkdir(exist_ok=True)
sounds = public/'voices'
sounds.mkdir(exist_ok=True)
models, voices = [], []
src = Path(sys.argv[1]).expanduser()

def model(key, title, file, bg=None):
    row = dict(id=key,nameCn=title,file=file)
    if bg: row['background']=bg
    models.append(row)

def sound(path, jp, cn, group, expr, tags, ident=None, label=''):
    path=Path(path)
    pcm=array.array('h',subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',str(path),'-ac','1','-ar','12000','-f','s16le','-']))
    if not pcm: raise ValueError(path)
    rms=[math.sqrt(sum(x*x for x in pcm[i:i+400])/400)/32768 for i in range(0,len(pcm),400)]
    shutil.copyfile(path,sounds/path.name)
    voices.append(dict(id=ident or path.stem,category=group,expression=expr,speaker='asuka',language='Japanese',source='recording',sourceTag=label or group,situations=tags.split(),text=jp,subtitle=jp,subtitleCn=cn,file=path.name,duration=round(len(pcm)/12000,3),rms_30fps=[round(v,5) for v in rms]))

def write():
    assert len(set(v['id'] for v in voices))==len(voices)
    (out/'index.json').write_text(json.dumps(models,ensure_ascii=False,indent=2))
    (sounds/'voices_manifest.json').write_text(json.dumps(dict(count=len(voices),voices=voices),ensure_ascii=False))
    print(len(models),'models,',len(voices),'voices,',round(sum(v['duration'] for v in voices),1),'seconds')

for pose,title in [('Standing','驾驶服 · 站立'),('Cover','驾驶服 · 掩体'),('Aim','驾驶服 · 瞄准')]:
    source=src/'art'/'Asuka'/pose/'Sprite Sheet'
    for item in source.glob('c830*'): shutil.copyfile(item,out/item.name)
    model('builtin-'+pose.lower(),title,next(source.glob('*.skel')).name)
lines=Path(__file__).with_name('wille.txt')
texts=lines.read_text().splitlines() if lines.exists() else []
events={3:'evt_startup',12:'evt_poke_spam',15:'evt_agent_done',23:'evt_poke_head',26:'evt_wake_up',33:'evt_skin_change',36:'evt_agent_working',9:'evt_agent_error'}
exprs='Curious Tired Surprised Smile Determined Focused Focused Annoyed Disdain Angry Sad Neutral Tsundere Determined Smirk Smile Tsundere Embarrassed Angry Annoyed Focused Sleepy Curious Curious Tired Thinking Annoyed Smile Determined Embarrassed Focused Confused Curious Smirk Thinking Happy Annoyed Focused Angry Determined Determined Happy'.split()
for bank,prefix in enumerate(['c835_', 'c835_02_']):
    files=sorted(p for p in (src/'voice').rglob(prefix+'*.wav') if p.name[len(prefix)].isalpha())
    assert len(files)==42, len(files)
    for i,f in enumerate(files):
        kind=f.stem[len(prefix):]
        group='日常' if i in [0,1,2,12,14,15,16,17,*range(21,32)] else '战斗'
        tags={3:'greeting',12:'scold',15:'praise',21:'idle',22:'tired',23:'curious',26:'scold',28:'coding',33:'praise',35:'praise',36:'coding',38:'error',41:'gaming'}.get(i,'idle' if group=='日常' else 'gaming')
        if bank and i==22:tags='tired late_night'
        jp,cn=texts[bank*42+i].split('|') if texts else ('',kind.replace('_',' '))
        sound(f,jp,cn,group,exprs[i],tags,events.get(i) if not bank else None,('WILLE' if not bank else '海之悲歌')+' · '+group)
assert len(voices)==84
write()
