/* Génération des visuels Alixco Luxe via z-ai-web-dev-sdk (séquentiel, robuste). */
import ZAI from 'z-ai-web-dev-sdk'
import fs from 'fs'
import path from 'path'

const OUT = '/home/z/my-project/public/images'
const P = path.join(OUT, 'products')

const IMAGES = [
  { file: path.join(OUT, 'hero.jpg'), size: '1344x768', prompt: 'Close-up of artisan hands engraving a name into a leather bracelet with professional tool, warm workshop lighting, golden hour glow, luxury craftsmanship atelier, shallow depth of field, warm orange and gold tones, photorealistic, high quality' },
  { file: path.join(OUT, 'atelier.jpg'), size: '1344x768', prompt: 'Wide view of a warm artisan craft workshop, wooden workbench with engraving tools, brushes, canvases and jewelry, sunlight through window, cozy creative atelier, warm amber tones, photorealistic, high quality' },
  { file: path.join(P, 'bracelet-cuir.jpg'), size: '1024x1024', prompt: 'Elegant brown leather bracelet with engraved name plate, gold clasp, luxury product photography on beige sand background, soft studio light, close-up detail, photorealistic, high quality' },
  { file: path.join(P, 'collier-pendentif.jpg'), size: '1024x1024', prompt: 'Delicate gold necklace with round pendant engraved with initials, luxury jewelry product photography on ivory silk fabric, soft warm studio lighting, macro detail, photorealistic, high quality' },
  { file: path.join(P, 'bague-gravee.jpg'), size: '1024x1024', prompt: 'Elegant silver ring with engraved message inside, luxury jewelry product photography on cream stone surface, soft warm light, macro detail, photorealistic, high quality' },
  { file: path.join(P, 'tableau-portrait.jpg'), size: '1024x1024', prompt: 'Personalized portrait painting on canvas displayed on wooden easel, realistic oil painting of a smiling African woman, warm home interior, artistic studio, photorealistic, high quality' },
  { file: path.join(P, 'tableau-abstrait.jpg'), size: '1024x1024', prompt: 'Abstract painting with gold leaf texture and terracotta orange strokes on ivory canvas, elegant modern art piece leaning on wall, warm lighting, high quality product photography' },
  { file: path.join(P, 'plaque-bois.jpg'), size: '1024x1024', prompt: 'Beautifully engraved wooden plaque with ornate name lettering, luxury craft product photography on rustic wooden table, warm workshop light, macro detail, photorealistic, high quality' },
  { file: path.join(P, 'tasse-gravee.jpg'), size: '1024x1024', prompt: 'Ceramic mug with engraved custom name and heart symbol, ivory ceramic, elegant product photography on beige linen background, warm studio light, photorealistic, high quality' },
  { file: path.join(P, 'porte-cles.jpg'), size: '1024x1024', prompt: 'Premium metal keyring with engraved initials disc and small heart charm, luxury product photography on warm stone surface, soft light, macro detail, photorealistic, high quality' },
  { file: path.join(P, 'tshirt-perso.jpg'), size: '1024x1024', prompt: 'Elegant cream colored t-shirt with printed custom name lettering in gold, folded stylish display on wooden table, warm studio light, product photography, photorealistic, high quality' },
  { file: path.join(P, 'totebag.jpg'), size: '1024x1024', prompt: 'Natural canvas tote bag with elegant custom printed monogram design, hanging against beige wall with dried flowers, warm light, product photography, photorealistic, high quality' },
  { file: path.join(P, 'coffret-cadeau.jpg'), size: '1024x1024', prompt: 'Luxury gift box with kraft paper and golden ribbon, small engraved leather goods and jewelry inside, elegant unboxing scene, warm candle light, beige background, product photography, photorealistic, high quality' },
  { file: path.join(P, 'bougie-pot.jpg'), size: '1024x1024', prompt: 'Handmade scented candle in engraved glass jar with wooden lid, ivory wax, luxury product photography on beige ceramic plate, warm soft light, photorealistic, high quality' },
  { file: path.join(P, 'set-mariage.jpg'), size: '1024x1024', prompt: 'Set of matching engraved gold bracelets and pendant for couple, wedding jewelry set on ivory velvet, luxury macro product photography, warm golden light, photorealistic, high quality' },
  { file: path.join(P, 'sur-mesure.jpg'), size: '1024x1024', prompt: 'Artisan sketching a custom jewelry design on paper with pencil, hands with tools and sketches on wooden desk, warm workshop light, creative atmosphere, photorealistic, high quality' },
  { file: path.join(OUT, 'livraison.jpg'), size: '1344x768', prompt: 'Elegant kraft parcel boxes wrapped with twine and dried flowers stacked on wooden table, warm sunlight, ready for delivery, beige and terracotta tones, product photography, photorealistic, high quality' },
  { file: path.join(OUT, 'savoir-faire.jpg'), size: '1344x768', prompt: 'Macro photo of engraving tool carving elegant letters into gold metal jewelry, glowing golden dust, luxury craftsmanship detail, dark warm background, photorealistic, high quality' },
]

async function main() {
  fs.mkdirSync(P, { recursive: true })
  const zai = await ZAI.create()
  const missing = IMAGES.filter((img) => !fs.existsSync(img.file))
  console.log(`Images à générer : ${missing.length}/${IMAGES.length}`)

  for (const img of missing) {
    let ok = false
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        console.log(`Génération ${img.file} (essai ${attempt})...`)
        const response = await zai.images.generations.create({ prompt: img.prompt, size: img.size })
        const b64 = response?.data?.[0]?.base64
        if (!b64) throw new Error('réponse vide')
        const buffer = Buffer.from(b64, 'base64')
        if (buffer.length < 10000) throw new Error('image trop petite')
        fs.writeFileSync(img.file, buffer)
        console.log(`OK : ${img.file} (${Math.round(buffer.length / 1024)} Ko)`)
        ok = true
      } catch (e) {
        console.error(`Échec (${e.message}), nouvelle tentative dans 3 s...`)
        await new Promise((r) => setTimeout(r, 3000))
      }
    }
    if (!ok) console.error(`ABANDON : ${img.file}`)
  }
  console.log('IMAGES_DONE')
  console.log(fs.readdirSync(OUT).join(', '))
}

main().catch((e) => { console.error('FATAL', e); process.exit(1) })
