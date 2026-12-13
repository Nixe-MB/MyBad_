DROP FILES HERE, then run:   python3 tools/add.py auto

  pictures (jpg png webp gif heic)  -> Gallery   (resized + thumbnail; sub-folder name = tag, e.g. inbox/art/x.jpg)
  videos   (mp4 webm mov)           -> Videos    (GitHub rejects files over 100 MB: use a YouTube link for big ones)
  PDFs                              -> Stories   (text + cover + every picture inside are extracted)
  links.txt with YouTube URLs       -> Videos    (one link per line)

Each add also writes a line in the Dev Log. Originals are moved to inbox/done/.
Full guide: GUIDE.md
