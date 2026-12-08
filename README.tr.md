# Sphyrex Video Skill

[English](README.md)

Kendi ses kaydından bitmiş bir Shorts/Reels (9:16) ya da YouTube (16:9) videosu çıkarır; sahneleri Claude Code yazar.
[Sphyrex](https://www.youtube.com/@sphyrex) kanalının videolarını üreten hattın herkesin çalıştırabileceği sade hâli.

![demo](assets/demo-preview.gif)

**Video tek bir JSON dosyası.** Claude sesini kelime kelime zamanlarıyla okur, `plan.json`'u yazar, Remotion şablonu
çizer. Sonra bir kontrol, "bitti" denmeden önce her kareye ve ses seviyesine bakar.

## Ne yapıyor

1. **Sesini toparlar:** tekrar edilen hatalı okumalar kesilir, uzun duraklar 0,25 sn'ye iner, -14 LUFS.
2. **Yerelde yazıya döker** (whisper.cpp, kelime kelime). Ses bilgisayarından çıkmaz.
3. **Sahneleri kelimelere göre yazar:** anahtar kelimesi sarı kutuda serif başlık, gerçek komutları yazan
   terminal, yakınlaşan ekran kaydı, numaralı adımlar, sayan rakam, görsel ızgarası, mühürler (`TUTTU` / `PATLADI`),
   yeşil/kırmızı hüküm, kelime kelime altyazı. Her sahne yavaşça hareket eden tam kadraj bir yapay zekâ görseli
   ya da klibi üstünde durur (senin ürettiğin, içinde yazı olmayan).
4. **Ses tasarımı:** sesinin altında kısılan bir müzik ve geçişlere, mühürlere, yazmaya küçük efektler; hepsi
   kodla üretilir. Sonra Remotion'la render alır.
5. **Kontrol eder:** bozuk, 1,5 sn'den uzun donan ya da siyah kare ve -16..-12 LUFS dışı ses. Çıkış kodu 2 = yayınlama.

## Gerekenler

Node 20+, ffmpeg, numpy'li Python 3, [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (`whisper-cli`) ve
`ggml-large-v3-turbo.bin` gibi bir model.

## Kurulum

```bash
git clone https://github.com/OnurrUgur/sphyrex-video-skill ~/.claude/skills/sphyrex-video-skill
```

(Codex CLI: `~/.codex/skills/`, Antigravity: `~/.agents/skills/`.)

Sonra Claude'a: *"ses.wav'dan bir Shorts yap"*.

## Örneği dene

```bash
cd ~/.claude/skills/sphyrex-video-skill/template
npm install && npm run render
python3 ../scripts/check.py out/video.mp4
```

Örnekteki ses macOS'un metin okuma sesi; yalnız örnek kayıtsız çalışsın diye. Skill senin kendi sesin için yapıldı.

## Lisans

Bu depo MIT. [Remotion](https://www.remotion.dev/license) bireyler ve en fazla üç kişilik şirketler için ücretsiz;
daha büyük şirketler Remotion lisansı almalı. Sora ve Fraunces yazı tipleri SIL Open Font License altında.
`template/public/media/bg/` içindeki örnek arka planları Sphyrex demo için Google Flow'la üretti; kendi videoların için kendi görsellerini kullan.
