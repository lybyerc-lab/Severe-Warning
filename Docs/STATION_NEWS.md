# This just in: announcing an update

The start screen breaks into its own programme once after an update. The stories are the
`STATION_NEWS` list under `[SW:UI:BULLETIN]` in `MechanicsLab/SevereWeather_Warning.html`.

## Every update players would notice

1. Add a story at the top of the list. `id` is the date and a letter (`2027-01-04a`), and has to
   sort after the one below it: that is how the game knows who has missed what. Never change the
   id of a published story, or everyone sees it again.
2. `headline`: one line. `story`: two short sentences or fewer. `brief`: how it will read
   later as one line under "In other news". `places`: when each shot starts and which county it is in.
3. Take `clip`, `still`, `places` and `story` off the story below it and delete its two files.
   Keep its `brief`. Only the newest story carries a clip.
4. Drop stories from the bottom once there are more than about six.

A fix nobody would notice needs no story, and is then published without a bulletin.

## The clip

`assets/news/<name>.mp4`, with a still from it in `assets/art/news-<name>.webp`.

- About 10 seconds, three or four shots, no sound, no HUD and no lettering in the picture.
- Keep what matters in the top half. The words cover the bottom half on a phone.
- It loops, so the last shot runs into the first.
- 854x394, H.264, under 1.2 MB. Everyone downloads it with the page:

```
ffmpeg -framerate 24 -i %04d.jpg -vf "scale=854:394:flags=lanczos,format=yuv420p" -an \
  -c:v libx264 -profile:v high -level 3.1 -preset veryslow -crf 31 -movflags +faststart name.mp4
```

Playwright's own Chromium cannot open H.264 and shows the still, which is what a phone that
refuses the clip would show. To see it play, use Google Chrome.
