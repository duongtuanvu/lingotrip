# Visual Lab D06 · Học sâu / Về quầy trà

Apply `deep-lesson.patch` to the isolated restaurant/run base
`lingo-restaurant-run-candidate`. Only five paths in
`deep-lesson-files.txt` are intended for integration. No runtime,
save, UI shell, release, generator or other object changes.

At the actual café order counter, the existing quick card exposes
**Học sâu**. This opens a separate study screen inside the same dock:
a full sentence in Mandarin, its pinyin and natural Vietnamese, then
one contextual transfer question contrasting “một tách hồng trà nóng”
and “hai tách trà xanh.” Feedback shows the reasoning and permits
retry. **Về quầy trà** or Escape returns to the same quick card and
restores focus on Học sâu without moving the actor or clearing the
existing quick-card state; closing the quick card returns the normal
world/HUD focus. No grading, analytics, storage, persistence, fetch or
externally hosted lesson/audio added. Sources are optional click-only.

Source: two published records `final-travel-black-tea` and
`final-travel-green-tea` in
`content/learning/final-travel-phrases.json`. Their complete Chinese and
Vietnamese sentences are snapshotted exactly and verified against the
runtime curriculum corpus by a Node test rather than shipping every
record to this Lab view. Pinyin renders the first sentence with spoken
tone sandhi `yì bēi`; the Taiwan MOE elementary dictionary's
[綠茶 reading](https://dict.concised.moe.edu.tw/dictView.jsp?ID=15774&la=0&powerMode=0)
and [杯 reading](https://dict.concised.moe.edu.tw/dictView.jsp?ID=459&la=0&powerMode=0)
are corroborating references, not the lesson text source. No official
proficiency or pronunciation-grading claim. This sample is supported
only on the existing café counter.
