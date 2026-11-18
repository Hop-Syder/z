#!/bin/bash
# Génération des visuels Alixco Luxe (données de démonstration)
P=/home/z/my-project/public/images
S=1024x1024

z-ai image -p "Close-up of artisan hands engraving a name into a leather bracelet with professional tool, warm workshop lighting, golden hour glow, luxury craftsmanship atelier, shallow depth of field, warm orange and gold tones, photorealistic, high quality" -o "$P/hero.jpg" -s 1440x720 &
z-ai image -p "Wide view of a warm artisan craft workshop, wooden workbench with engraving tools, brushes, canvases and jewelry, sunlight through window, cozy creative atelier, warm amber tones, photorealistic, high quality" -o "$P/atelier.jpg" -s 1344x768 &
wait

z-ai image -p "Elegant brown leather bracelet with engraved name plate, gold clasp, luxury product photography on beige sand background, soft studio light, close-up detail, photorealistic, high quality" -o "$P/products/bracelet-cuir.jpg" -s $S &
z-ai image -p "Delicate gold necklace with round pendant engraved with initials, luxury jewelry product photography on ivory silk fabric, soft warm studio lighting, macro detail, photorealistic, high quality" -o "$P/products/collier-pendentif.jpg" -s $S &
z-ai image -p "Elegant silver ring with engraved message inside, luxury jewelry product photography on cream stone surface, soft warm light, macro detail, photorealistic, high quality" -o "$P/products/bague-gravee.jpg" -s $S &
z-ai image -p "Personalized portrait painting on canvas displayed on wooden easel, realistic oil painting of a smiling African woman, warm home interior, artistic studio, photorealistic, high quality" -o "$P/products/tableau-portrait.jpg" -s $S &
z-ai image -p "Abstract painting with gold leaf texture and terracotta orange strokes on ivory canvas, elegant modern art piece leaning on wall, warm lighting, high quality product photography" -o "$P/products/tableau-abstrait.jpg" -s $S &
wait

z-ai image -p "Beautifully engraved wooden plaque with ornate name lettering, luxury craft product photography on rustic wooden table, warm workshop light, macro detail, photorealistic, high quality" -o "$P/products/plaque-bois.jpg" -s $S &
z-ai image -p "Ceramic mug with engraved custom name and heart symbol, ivory ceramic, elegant product photography on beige linen background, warm studio light, photorealistic, high quality" -o "$P/products/tasse-gravee.jpg" -s $S &
z-ai image -p "Premium metal keyring with engraved initials disc and small heart charm, luxury product photography on warm stone surface, soft light, macro detail, photorealistic, high quality" -o "$P/products/porte-cles.jpg" -s $S &
z-ai image -p "Elegant cream colored t-shirt with elegant printed custom name lettering in gold, folded stylish display on wooden table, warm studio light, product photography, photorealistic, high quality" -o "$P/products/tshirt-perso.jpg" -s $S &
z-ai image -p "Natural canvas tote bag with elegant custom printed monogram design, hanging against beige wall with dried flowers, warm light, product photography, photorealistic, high quality" -o "$P/products/totebag.jpg" -s $S &
wait

z-ai image -p "Luxury gift box with kraft paper and golden ribbon, small engraved leather goods and jewelry inside, elegant unboxing scene, warm candle light, beige background, product photography, photorealistic, high quality" -o "$P/products/coffret-cadeau.jpg" -s $S &
z-ai image -p "Handmade scented candle in engraved glass jar with wooden lid, ivory wax, luxury product photography on beige ceramic plate, warm soft light, photorealistic, high quality" -o "$P/products/bougie-pot.jpg" -s $S &
z-ai image -p "Set of matching engraved gold bracelets and pendant for couple, wedding jewelry set on ivory velvet, luxury macro product photography, warm golden light, photorealistic, high quality" -o "$P/products/set-mariage.jpg" -s $S &
z-ai image -p "Artisan sketching a custom jewelry design on paper with pencil, hands with tools and sketches on wooden desk, warm workshop light, creative atmosphere, photorealistic, high quality" -o "$P/products/sur-mesure.jpg" -s $S &
wait

z-ai image -p "Elegant kraft parcel boxes wrapped with twine and dried flowers stacked on wooden table, warm sunlight, ready for delivery, beige and terracotta tones, product photography, photorealistic, high quality" -o "$P/livraison.jpg" -s 1344x768 &
z-ai image -p "Macro photo of engraving tool carving elegant letters into gold metal jewelry, glowing sparks of golden dust, luxury craftsmanship detail, dark warm background, photorealistic, high quality" -o "$P/savoir-faire.jpg" -s 1344x768 &
wait
echo "IMAGES_DONE"
ls -la "$P" "$P/products"
