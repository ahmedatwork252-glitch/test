"""Owner-operated forced alignment for authorized audio + existing line times.
No invented or interpolated words. Missing/low-confidence alignment stays line-only.
WhisperX and model weights must be installed by the service owner, not listeners.
"""
import argparse
import json
import math
import pathlib
import unicodedata

def normal(s):
    return "".join(c for c in unicodedata.normalize("NFKC", s).casefold() if c.isalnum())

def validated_line(source, words, minimum=0.35):
    begin, end = float(source["start"]), float(source["end"])
    text = source["text"]
    result = {"lineStart": begin, "lineEnd": end, "text": text, "words": []}
    originals = text.split()
    if not originals or len(words) != len(originals):
        return result
    previous = begin
    for original, w in zip(originals, words):
        try:
            a, b, score = float(w["start"]), float(w["end"]), float(w["score"])
            if not all(map(math.isfinite, (a,b,score))) or a < previous or b <= a or b > end or score < minimum:
                return {"lineStart":begin,"lineEnd":end,"text":text,"words":[]}
            if not normal(original) or normal(original) != normal(w["word"]):
                return {"lineStart":begin,"lineEnd":end,"text":text,"words":[]}
            result["words"].append({"word":original,"start":a,"end":b,"confidence":score})
            previous = b
        except (KeyError, ValueError, TypeError):
            return {"lineStart":begin,"lineEnd":end,"text":text,"words":[]}
    result["confidence"] = min(w["confidence"] for w in result["words"])
    return result

def align(audio_path, source, language, device="cpu"):
    import whisperx
    audio = whisperx.load_audio(str(audio_path))
    duration = len(audio) / 16000
    if duration <= 0 or duration > 900:
        raise ValueError("Authorized audio must be between 0 and 15 minutes")
    if not isinstance(source,list) or not 1 <= len(source) <= 1000:
        raise ValueError("Expected 1–1000 genuine timed lines")
    segments = []
    prev = 0
    for row in source:
        a,b = float(row["start"]),float(row["end"])
        text = str(row["text"]).strip()
        if not all(map(math.isfinite,(a,b))) or a < prev or b <= a or b > duration+.01 or not text or len(text)>1000:
            raise ValueError("Invalid source line timing")
        segments.append({"start":a,"end":b,"text":text})
        prev=b
    model,metadata = whisperx.load_align_model(language_code=language,device=device)
    # One line per input call keeps mapping explicit even if model skips a segment.
    result=[]
    for seg in segments:
        output = whisperx.align([seg],model,metadata,audio,device,return_char_alignments=False)
        candidates = [word for line in output.get("segments",[]) for word in line.get("words",[])]
        result.append(validated_line(seg,candidates))
    return {"language":language,"alignment":"model-estimate","provider":"WhisperX forced alignment","version":7,"lines":result,
            "coverage":sum(bool(l["words"]) for l in result)/len(result)}

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("audio",type=pathlib.Path)
    p.add_argument("lines",type=pathlib.Path,help="JSON list: start, end (seconds), text")
    p.add_argument("output",type=pathlib.Path)
    p.add_argument("--language",required=True)
    p.add_argument("--device",choices=("cpu","cuda"),default="cpu")
    p.add_argument("--authorized",action="store_true",required=True)
    a=p.parse_args()
    a.output.write_text(json.dumps(align(a.audio,json.loads(a.lines.read_text()),a.language,a.device),ensure_ascii=False,indent=2),encoding="utf-8")
