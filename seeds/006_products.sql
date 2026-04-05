-- Seed: Artisanal Moroccan products
-- Products, variants, images, categories, inventory, and pricebook entries

-- =============================================
-- 1. Leather Pouf - Dar Dbagh
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001',
   'Moroccan Leather Pouf – Hand-Stitched',
   'moroccan-leather-pouf-hand-stitched',
   'DDB-POUF-001',
   'Authentic Moroccan leather pouf handcrafted in the tanneries of Fez. Made from genuine goat leather, hand-dyed using natural pigments and sun-dried on the rooftops of the medina. Each pouf is hand-stitched with intricate geometric embroidery by master artisans (maalems). Stuffed with cotton filling for comfort. Perfect as extra seating, a footrest, or a decorative accent in any living space.',
   'Hand-stitched leather pouf from the tanneries of Fez, made with naturally dyed goat leather.',
   'active', true,
   'Moroccan Leather Pouf – Handmade in Fez | Artisanal Home Decor',
   'Authentic hand-stitched Moroccan leather pouf crafted in Fez tanneries. Naturally dyed goat leather with geometric embroidery.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'Natural Tan', 'DDB-POUF-001-TAN', 450.00, 550.00, 180.00, 2500, true, 0),
  ('f1000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000001', 'Dark Brown', 'DDB-POUF-001-BRN', 450.00, 550.00, 180.00, 2500, true, 1),
  ('f1000000-0000-0000-0000-000000000003', 'f0000000-0000-0000-0000-000000000001', 'Saffron Yellow', 'DDB-POUF-001-YLW', 480.00, 580.00, 195.00, 2500, true, 2),
  ('f1000000-0000-0000-0000-000000000004', 'f0000000-0000-0000-0000-000000000001', 'Indigo Blue', 'DDB-POUF-001-BLU', 480.00, 580.00, 195.00, 2500, true, 3);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1590736969955-71cc94801759?w=800', 'Moroccan leather pouf in natural tan', 0, true),
  ('f0000000-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1600166898405-da9535204843?w=800', 'Hand-stitched leather pouf close-up detail', 1, false),
  ('f0000000-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1594026112284-02bb6f3352fe?w=800', 'Moroccan pouf in living room setting', 2, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000012'),
  ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000007');

-- =============================================
-- 2. Babouche Slippers - Dar Dbagh
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001',
   'Babouche Slippers – Traditional Pointed Toe',
   'babouche-slippers-traditional-pointed-toe',
   'DDB-BAB-001',
   'Classic Moroccan babouche slippers handcrafted from soft goat leather in the medina of Fez. The pointed-toe design is a hallmark of Fassi craftsmanship. Naturally dyed and hand-sewn by artisans who have perfected this craft over generations. Lightweight, breathable, and incredibly comfortable — perfect for indoor wear or as elegant guest slippers.',
   'Traditional pointed-toe babouche slippers, handcrafted from soft goat leather in Fez.',
   'active', true,
   'Moroccan Babouche Slippers – Handmade Leather | Traditional Fez Craft',
   'Handcrafted Moroccan babouche slippers in soft goat leather. Traditional pointed-toe design from the medina of Fez.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000011', 'f0000000-0000-0000-0000-000000000002', 'White – Size 38', 'DDB-BAB-001-WHT-38', 180.00, NULL, 65.00, 350, true, 0),
  ('f1000000-0000-0000-0000-000000000012', 'f0000000-0000-0000-0000-000000000002', 'White – Size 40', 'DDB-BAB-001-WHT-40', 180.00, NULL, 65.00, 380, true, 1),
  ('f1000000-0000-0000-0000-000000000013', 'f0000000-0000-0000-0000-000000000002', 'White – Size 42', 'DDB-BAB-001-WHT-42', 180.00, NULL, 65.00, 400, true, 2),
  ('f1000000-0000-0000-0000-000000000014', 'f0000000-0000-0000-0000-000000000002', 'Camel – Size 38', 'DDB-BAB-001-CML-38', 180.00, NULL, 65.00, 350, true, 3),
  ('f1000000-0000-0000-0000-000000000015', 'f0000000-0000-0000-0000-000000000002', 'Camel – Size 40', 'DDB-BAB-001-CML-40', 180.00, NULL, 65.00, 380, true, 4),
  ('f1000000-0000-0000-0000-000000000016', 'f0000000-0000-0000-0000-000000000002', 'Camel – Size 42', 'DDB-BAB-001-CML-42', 180.00, NULL, 65.00, 400, true, 5),
  ('f1000000-0000-0000-0000-000000000017', 'f0000000-0000-0000-0000-000000000002', 'Black – Size 40', 'DDB-BAB-001-BLK-40', 195.00, NULL, 70.00, 380, true, 6),
  ('f1000000-0000-0000-0000-000000000018', 'f0000000-0000-0000-0000-000000000002', 'Black – Size 42', 'DDB-BAB-001-BLK-42', 195.00, NULL, 70.00, 400, true, 7);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000002', 'https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=800', 'Traditional Moroccan babouche slippers in white leather', 0, true),
  ('f0000000-0000-0000-0000-000000000002', 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800', 'Babouche slippers handmade detail', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000013'),
  ('f0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001');

-- =============================================
-- 3. Leather Crossbody Bag - Dar Dbagh
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000001',
   'Medina Crossbody Bag – Handcrafted Leather',
   'medina-crossbody-bag-handcrafted-leather',
   'DDB-BAG-001',
   'A beautifully crafted crossbody bag made from vegetable-tanned leather in the ancient tanneries of Fez. Features an adjustable strap, a secure magnetic clasp, and an interior pocket. The leather is hand-dyed using traditional methods with natural pigments — each bag develops a unique patina over time. Compact yet spacious enough for daily essentials.',
   'Handcrafted crossbody bag in vegetable-tanned leather from Fez tanneries.',
   'active', false,
   'Medina Crossbody Leather Bag – Handmade in Fez',
   'Vegetable-tanned leather crossbody bag handcrafted in Fez. Naturally dyed with unique patina.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000021', 'f0000000-0000-0000-0000-000000000003', 'Honey Brown', 'DDB-BAG-001-HNY', 320.00, 400.00, 120.00, 450, true, 0),
  ('f1000000-0000-0000-0000-000000000022', 'f0000000-0000-0000-0000-000000000003', 'Dark Cognac', 'DDB-BAG-001-COG', 320.00, 400.00, 120.00, 450, true, 1),
  ('f1000000-0000-0000-0000-000000000023', 'f0000000-0000-0000-0000-000000000003', 'Black', 'DDB-BAG-001-BLK', 340.00, 420.00, 130.00, 450, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000003', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800', 'Handcrafted leather crossbody bag in honey brown', 0, true),
  ('f0000000-0000-0000-0000-000000000003', 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800', 'Leather bag interior detail', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000011'),
  ('f0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001');

-- =============================================
-- 4. Hand-Painted Ceramic Plate - Zellige Art
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000002',
   'Fassi Ceramic Plate – Hand-Painted Blue',
   'fassi-ceramic-plate-hand-painted-blue',
   'ZAR-PLT-001',
   'Exquisite hand-painted ceramic plate from the pottery workshops of Fez. Each plate features intricate blue-and-white geometric and floral motifs inspired by centuries of Andalusian and Moorish design. Crafted from local clay, shaped on a traditional wheel, and painted entirely by hand before being kiln-fired at high temperature. Food-safe glaze. Can be used as a serving dish or displayed as wall art.',
   'Hand-painted Fassi ceramic plate with blue geometric motifs, crafted in Fez.',
   'active', true,
   'Hand-Painted Fassi Ceramic Plate – Blue Moroccan Pottery',
   'Authentic Fez ceramic plate with hand-painted blue-and-white geometric patterns. Food-safe, kiln-fired artisanal pottery.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000031', 'f0000000-0000-0000-0000-000000000004', 'Small (20cm)', 'ZAR-PLT-001-S', 120.00, NULL, 40.00, 600, true, 0),
  ('f1000000-0000-0000-0000-000000000032', 'f0000000-0000-0000-0000-000000000004', 'Medium (30cm)', 'ZAR-PLT-001-M', 220.00, NULL, 70.00, 1100, true, 1),
  ('f1000000-0000-0000-0000-000000000033', 'f0000000-0000-0000-0000-000000000004', 'Large (40cm)', 'ZAR-PLT-001-L', 350.00, 420.00, 110.00, 1800, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000004', 'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?w=800', 'Hand-painted Fassi ceramic plate with blue motifs', 0, true),
  ('f0000000-0000-0000-0000-000000000004', 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=800', 'Moroccan ceramic plates stacked', 1, false),
  ('f0000000-0000-0000-0000-000000000004', 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800', 'Ceramic plate wall display', 2, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000021'),
  ('f0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000007');

-- =============================================
-- 5. Zellige Tile Set - Zellige Art
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000005', 'd0000000-0000-0000-0000-000000000002',
   'Zellige Tile Set – Traditional Mosaic (1m²)',
   'zellige-tile-set-traditional-mosaic',
   'ZAR-ZLG-001',
   'Authentic zellige tiles hand-cut and glazed in Fez. Each tile is individually shaped by a master craftsman (maallam) using a hammer and chisel — no two tiles are exactly alike. The slight variations in color and shape are what give zellige its distinctive charm. This set covers approximately 1 square meter. Available in classic Fez blue, emerald green, and natural white. Perfect for kitchen backsplashes, bathroom walls, or tabletop projects.',
   'Hand-cut zellige mosaic tiles from Fez, 1m² set with traditional glazes.',
   'active', false,
   'Zellige Mosaic Tiles – Handmade in Fez | 1m² Set',
   'Authentic hand-cut zellige tiles from Fez. Traditional glazes in blue, green, and white. 1m² coverage per set.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000041', 'f0000000-0000-0000-0000-000000000005', 'Fez Blue', 'ZAR-ZLG-001-BLU', 850.00, NULL, 320.00, 12000, true, 0),
  ('f1000000-0000-0000-0000-000000000042', 'f0000000-0000-0000-0000-000000000005', 'Emerald Green', 'ZAR-ZLG-001-GRN', 850.00, NULL, 320.00, 12000, true, 1),
  ('f1000000-0000-0000-0000-000000000043', 'f0000000-0000-0000-0000-000000000005', 'Natural White', 'ZAR-ZLG-001-WHT', 780.00, NULL, 290.00, 12000, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000005', 'https://images.unsplash.com/photo-1528698827591-e19cef791f48?w=800', 'Traditional blue zellige tiles close-up', 0, true),
  ('f0000000-0000-0000-0000-000000000005', 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800', 'Zellige tiles installed on wall', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000022'),
  ('f0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000007');

-- =============================================
-- 6. Berber Rug - Tapis du Moyen Atlas
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000006', 'd0000000-0000-0000-0000-000000000007',
   'Beni Ourain Rug – Hand-Knotted Wool',
   'beni-ourain-rug-hand-knotted-wool',
   'TMA-RUG-001',
   'Iconic Beni Ourain rug handknotted by Berber women in the Middle Atlas mountains. Made from 100% natural, undyed sheep wool — soft, plush, and incredibly warm. The minimalist diamond and line patterns are traditional tribal symbols passed down through generations. Each rug takes weeks to complete on a traditional upright loom. The cream-white base with dark geometric motifs makes it a timeless piece for modern and traditional interiors alike.',
   'Handknotted Beni Ourain wool rug from the Middle Atlas, with traditional diamond patterns.',
   'active', true,
   'Beni Ourain Berber Rug – Handknotted Wool from Morocco',
   'Authentic Beni Ourain rug handknotted by Berber artisans. 100% natural undyed wool with traditional diamond patterns.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000051', 'f0000000-0000-0000-0000-000000000006', '150 x 200 cm', 'TMA-RUG-001-150', 2800.00, 3500.00, 1100.00, 8000, true, 0),
  ('f1000000-0000-0000-0000-000000000052', 'f0000000-0000-0000-0000-000000000006', '200 x 300 cm', 'TMA-RUG-001-200', 4500.00, 5500.00, 1800.00, 14000, true, 1),
  ('f1000000-0000-0000-0000-000000000053', 'f0000000-0000-0000-0000-000000000006', '250 x 350 cm', 'TMA-RUG-001-250', 6200.00, 7500.00, 2500.00, 20000, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1600166898405-da9535204843?w=800', 'Beni Ourain rug with diamond pattern', 0, true),
  ('f0000000-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1581783898377-1c85bf937427?w=800', 'Berber rug detail showing hand-knotted wool texture', 1, false),
  ('f0000000-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800', 'Beni Ourain rug in modern living room', 2, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000006', 'e0000000-0000-0000-0000-000000000031'),
  ('f0000000-0000-0000-0000-000000000006', 'e0000000-0000-0000-0000-000000000007');

-- =============================================
-- 7. Handira Wedding Blanket - Fils de Soie
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003',
   'Handira Wedding Blanket – Sequined Wool',
   'handira-wedding-blanket-sequined-wool',
   'FDS-HND-001',
   'Traditional Moroccan handira wedding blanket, handwoven by Berber women using wool and cotton with decorative metal sequins. Traditionally draped over the bride''s shoulders during the wedding ceremony, the handira has become a sought-after decorative piece worldwide. Use as a bedspread, wall hanging, or throw. Each blanket is unique with its own pattern of sequins and fringe.',
   'Berber handira wedding blanket with wool and sequin detailing, handwoven in the Atlas region.',
   'active', false,
   'Handira Wedding Blanket – Berber Sequined Throw',
   'Handwoven Moroccan handira blanket with traditional sequin embellishments. Authentic Berber craftsmanship from the Atlas mountains.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000061', 'f0000000-0000-0000-0000-000000000007', 'Ivory with Silver Sequins', 'FDS-HND-001-IVR', 1800.00, 2200.00, 700.00, 3500, true, 0),
  ('f1000000-0000-0000-0000-000000000062', 'f0000000-0000-0000-0000-000000000007', 'Cream with Gold Sequins', 'FDS-HND-001-CRM', 1900.00, 2300.00, 750.00, 3500, true, 1);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000007', 'https://images.unsplash.com/photo-1596568600732-1f8e8e8e8e8e?w=800', 'Handira wedding blanket with sequins', 0, true),
  ('f0000000-0000-0000-0000-000000000007', 'https://images.unsplash.com/photo-1616627988170-56a2e7b0b4b4?w=800', 'Handira blanket close-up detail of sequins', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000032'),
  ('f0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000007');

-- =============================================
-- 8. Brass Lantern - Cuivre & Lumière
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000008', 'd0000000-0000-0000-0000-000000000005',
   'Marrakech Brass Lantern – Pierced Geometric',
   'marrakech-brass-lantern-pierced-geometric',
   'CEL-LNT-001',
   'Stunning hand-hammered brass lantern from the metalwork souks of Marrakech. Each panel is meticulously pierced with geometric star patterns using traditional hand tools, casting mesmerizing shadow patterns when lit. Can be used with candles or fitted with an electric bulb. Available in three sizes — perfect for tabletops, hanging, or floor placement. The brass develops a beautiful warm patina over time.',
   'Hand-hammered brass lantern with pierced star patterns, crafted in Marrakech.',
   'active', true,
   'Moroccan Brass Lantern – Hand-Pierced Star Pattern | Marrakech',
   'Handmade brass lantern with intricate pierced geometric patterns. Cast stunning shadow play. Crafted in Marrakech.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000071', 'f0000000-0000-0000-0000-000000000008', 'Small (25cm)', 'CEL-LNT-001-S', 280.00, NULL, 95.00, 1200, true, 0),
  ('f1000000-0000-0000-0000-000000000072', 'f0000000-0000-0000-0000-000000000008', 'Medium (40cm)', 'CEL-LNT-001-M', 520.00, 650.00, 180.00, 2800, true, 1),
  ('f1000000-0000-0000-0000-000000000073', 'f0000000-0000-0000-0000-000000000008', 'Large (60cm)', 'CEL-LNT-001-L', 880.00, 1050.00, 320.00, 5000, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000008', 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800', 'Moroccan brass lantern with geometric piercings', 0, true),
  ('f0000000-0000-0000-0000-000000000008', 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?w=800', 'Brass lantern shadow patterns on wall', 1, false),
  ('f0000000-0000-0000-0000-000000000008', 'https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?w=800', 'Multiple lanterns in Marrakech souk', 2, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000008', 'e0000000-0000-0000-0000-000000000051'),
  ('f0000000-0000-0000-0000-000000000008', 'e0000000-0000-0000-0000-000000000007');

-- =============================================
-- 9. Engraved Tea Tray - Cuivre & Lumière
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000009', 'd0000000-0000-0000-0000-000000000005',
   'Engraved Brass Tea Tray – Arabesque',
   'engraved-brass-tea-tray-arabesque',
   'CEL-TRY-001',
   'Beautifully engraved round brass tray with traditional Arabesque patterns. Hand-etched by master engravers in the Marrakech medina. Traditionally used for serving Moroccan mint tea, these trays are both functional and decorative. Pairs perfectly with a carved wood folding stand (sold separately). The detailed floral and geometric engravings reflect the artistic heritage of Moroccan metalwork.',
   'Hand-engraved brass tea tray with Arabesque patterns from Marrakech.',
   'active', false,
   'Engraved Moroccan Brass Tea Tray – Arabesque Pattern',
   'Hand-engraved brass tea tray with traditional Arabesque motifs. Artisanal Moroccan metalwork from Marrakech.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000081', 'f0000000-0000-0000-0000-000000000009', '40cm Diameter', 'CEL-TRY-001-40', 350.00, NULL, 130.00, 2000, true, 0),
  ('f1000000-0000-0000-0000-000000000082', 'f0000000-0000-0000-0000-000000000009', '60cm Diameter', 'CEL-TRY-001-60', 580.00, 700.00, 220.00, 3500, true, 1);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000009', 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?w=800', 'Engraved brass tea tray with Arabesque pattern', 0, true),
  ('f0000000-0000-0000-0000-000000000009', 'https://images.unsplash.com/photo-1571167530149-c1105da4c2c7?w=800', 'Moroccan tea service on brass tray', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000009', 'e0000000-0000-0000-0000-000000000052'),
  ('f0000000-0000-0000-0000-000000000009', 'e0000000-0000-0000-0000-000000000005');

-- =============================================
-- 10. Carved Cedar Mirror - Nqash Medina
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000010', 'd0000000-0000-0000-0000-000000000004',
   'Carved Cedar Mirror – Geometric Frame',
   'carved-cedar-mirror-geometric-frame',
   'NQM-MIR-001',
   'Handcarved cedar mirror frame featuring intricate geometric patterns inspired by traditional Moroccan architecture. Crafted by woodworkers in the medina of Essaouira, known for their mastery of cedar and thuya wood. The natural cedar aroma adds a sensory dimension to this decorative piece. The geometric rosette pattern is carved entirely by hand using traditional chisels. A stunning focal point for any room.',
   'Handcarved cedar mirror with geometric rosette frame, made in Essaouira.',
   'active', false,
   'Moroccan Cedar Mirror – Handcarved Geometric Frame',
   'Handcarved cedar wood mirror with traditional geometric patterns. Artisanal Essaouira woodwork with natural cedar aroma.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000091', 'f0000000-0000-0000-0000-000000000010', 'Small (30cm)', 'NQM-MIR-001-S', 280.00, NULL, 90.00, 1500, true, 0),
  ('f1000000-0000-0000-0000-000000000092', 'f0000000-0000-0000-0000-000000000010', 'Medium (50cm)', 'NQM-MIR-001-M', 480.00, 580.00, 160.00, 3000, true, 1),
  ('f1000000-0000-0000-0000-000000000093', 'f0000000-0000-0000-0000-000000000010', 'Large (80cm)', 'NQM-MIR-001-L', 780.00, 950.00, 280.00, 5500, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000010', 'https://images.unsplash.com/photo-1618220179428-22790b461013?w=800', 'Carved cedar mirror with geometric pattern', 0, true),
  ('f0000000-0000-0000-0000-000000000010', 'https://images.unsplash.com/photo-1582037928769-181f2644ecb7?w=800', 'Cedar wood carving detail', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000010', 'e0000000-0000-0000-0000-000000000004'),
  ('f0000000-0000-0000-0000-000000000010', 'e0000000-0000-0000-0000-000000000007');

-- =============================================
-- 11. Thuya Wood Box - Nqash Medina
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000011', 'd0000000-0000-0000-0000-000000000004',
   'Thuya Wood Jewelry Box – Marquetry Inlay',
   'thuya-wood-jewelry-box-marquetry-inlay',
   'NQM-BOX-001',
   'Exquisite jewelry box crafted from thuya wood — a rare burl wood found only in the Essaouira region of Morocco. Features intricate marquetry inlay with lemon wood and ebony details. The natural burl grain creates unique swirling patterns in each box. Lined with velvet interior. The warm, aromatic scent of thuya wood is a distinctive characteristic of this prized material.',
   'Thuya wood jewelry box with marquetry inlay, handcrafted in Essaouira.',
   'active', true,
   'Thuya Wood Jewelry Box – Marquetry Inlay | Essaouira Woodwork',
   'Handcrafted thuya burl wood jewelry box with marquetry inlay. Unique grain patterns. Made in Essaouira.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000101', 'f0000000-0000-0000-0000-000000000011', 'Small (12 x 8cm)', 'NQM-BOX-001-S', 150.00, NULL, 50.00, 300, true, 0),
  ('f1000000-0000-0000-0000-000000000102', 'f0000000-0000-0000-0000-000000000011', 'Medium (18 x 12cm)', 'NQM-BOX-001-M', 280.00, 340.00, 95.00, 600, true, 1),
  ('f1000000-0000-0000-0000-000000000103', 'f0000000-0000-0000-0000-000000000011', 'Large (25 x 18cm)', 'NQM-BOX-001-L', 420.00, 500.00, 150.00, 1000, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000011', 'https://images.unsplash.com/photo-1602751584552-8ba73aad10e1?w=800', 'Thuya wood jewelry box with marquetry inlay', 0, true),
  ('f0000000-0000-0000-0000-000000000011', 'https://images.unsplash.com/photo-1597696929736-6d13bed8e6a8?w=800', 'Open jewelry box showing velvet interior', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000011', 'e0000000-0000-0000-0000-000000000004'),
  ('f0000000-0000-0000-0000-000000000011', 'e0000000-0000-0000-0000-000000000007');

-- =============================================
-- 12. Argan Oil - Argane Naturel
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000012', 'd0000000-0000-0000-0000-000000000006',
   'Pure Argan Oil – Cold-Pressed Cosmetic Grade',
   'pure-argan-oil-cold-pressed-cosmetic',
   'ARG-OIL-001',
   'Premium cosmetic-grade argan oil, cold-pressed by women''s cooperatives in the Souss-Massa region. Extracted from the kernels of the argan tree — endemic to Morocco and UNESCO-protected. Rich in vitamin E, essential fatty acids, and antioxidants. Ideal for skin, hair, and nail care. This unroasted, unrefined oil retains its full nutritional profile. Light, fast-absorbing, and non-greasy. Certified organic.',
   'Cold-pressed pure argan oil from women''s cooperatives in the Souss region. Certified organic.',
   'active', true,
   'Pure Argan Oil – Cold-Pressed Organic | Moroccan Beauty',
   'Certified organic cold-pressed argan oil from Moroccan women cooperatives. Rich in vitamin E for skin, hair, and nail care.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000111', 'f0000000-0000-0000-0000-000000000012', '30ml Bottle', 'ARG-OIL-001-30', 120.00, NULL, 35.00, 80, true, 0),
  ('f1000000-0000-0000-0000-000000000112', 'f0000000-0000-0000-0000-000000000012', '60ml Bottle', 'ARG-OIL-001-60', 200.00, 240.00, 60.00, 140, true, 1),
  ('f1000000-0000-0000-0000-000000000113', 'f0000000-0000-0000-0000-000000000012', '100ml Bottle', 'ARG-OIL-001-100', 300.00, 360.00, 90.00, 220, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000012', 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=800', 'Pure argan oil glass bottle', 0, true),
  ('f0000000-0000-0000-0000-000000000012', 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=800', 'Argan nuts and oil extraction', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000012', 'e0000000-0000-0000-0000-000000000006');

-- =============================================
-- 13. Black Soap & Kessa Set - Argane Naturel
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000013', 'd0000000-0000-0000-0000-000000000006',
   'Hammam Ritual Set – Black Soap & Kessa Glove',
   'hammam-ritual-set-black-soap-kessa',
   'ARG-HAM-001',
   'Experience the traditional Moroccan hammam at home. This set includes pure beldi black soap (savon noir) made from olive oil and eucalyptus, and a traditional kessa exfoliating glove. The black soap softens the skin while the kessa glove removes dead skin cells — a ritual that has been central to Moroccan beauty culture for centuries. Leaves skin incredibly smooth and renewed.',
   'Traditional hammam set with pure beldi black soap and kessa exfoliating glove.',
   'active', false,
   'Moroccan Hammam Set – Black Soap & Kessa Glove',
   'Traditional Moroccan hammam ritual set. Pure beldi black soap with eucalyptus and kessa exfoliating glove for radiant skin.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000121', 'f0000000-0000-0000-0000-000000000013', 'Standard Set', 'ARG-HAM-001-STD', 95.00, 120.00, 30.00, 350, true, 0),
  ('f1000000-0000-0000-0000-000000000122', 'f0000000-0000-0000-0000-000000000013', 'Premium Set (with Ghassoul Clay)', 'ARG-HAM-001-PRM', 160.00, 200.00, 55.00, 600, true, 1);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000013', 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800', 'Moroccan black soap and kessa glove set', 0, true),
  ('f0000000-0000-0000-0000-000000000013', 'https://images.unsplash.com/photo-1570194065650-d99fb4b38b17?w=800', 'Hammam ritual products arrangement', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000013', 'e0000000-0000-0000-0000-000000000006');

-- =============================================
-- 14. Silk Caftan - Fils de Soie
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000014', 'd0000000-0000-0000-0000-000000000003',
   'Fassi Silk Caftan – Hand-Embroidered',
   'fassi-silk-caftan-hand-embroidered',
   'FDS-CFT-001',
   'Luxurious silk caftan handmade by master embroiderers in the medina of Fez. Features intricate ''tarz fassi'' (Fassi embroidery) along the neckline, sleeves, and hem — a technique that can take weeks to complete by hand. The flowing silhouette and rich fabric make it perfect for special occasions, weddings, and celebrations. Each piece is a wearable work of art representing the finest of Moroccan textile craftsmanship.',
   'Hand-embroidered silk caftan with traditional tarz fassi embroidery from Fez.',
   'active', false,
   'Fassi Silk Caftan – Hand-Embroidered Traditional Moroccan',
   'Luxurious hand-embroidered silk caftan with tarz fassi needlework. Handcrafted in the medina of Fez.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000131', 'f0000000-0000-0000-0000-000000000014', 'Emerald Green – S/M', 'FDS-CFT-001-GRN-SM', 2200.00, 2800.00, 850.00, 600, true, 0),
  ('f1000000-0000-0000-0000-000000000132', 'f0000000-0000-0000-0000-000000000014', 'Emerald Green – L/XL', 'FDS-CFT-001-GRN-LXL', 2200.00, 2800.00, 850.00, 650, true, 1),
  ('f1000000-0000-0000-0000-000000000133', 'f0000000-0000-0000-0000-000000000014', 'Royal Blue – S/M', 'FDS-CFT-001-BLU-SM', 2200.00, 2800.00, 850.00, 600, true, 2),
  ('f1000000-0000-0000-0000-000000000134', 'f0000000-0000-0000-0000-000000000014', 'Royal Blue – L/XL', 'FDS-CFT-001-BLU-LXL', 2200.00, 2800.00, 850.00, 650, true, 3),
  ('f1000000-0000-0000-0000-000000000135', 'f0000000-0000-0000-0000-000000000014', 'Burgundy – S/M', 'FDS-CFT-001-BRG-SM', 2400.00, 3000.00, 950.00, 600, true, 4),
  ('f1000000-0000-0000-0000-000000000136', 'f0000000-0000-0000-0000-000000000014', 'Burgundy – L/XL', 'FDS-CFT-001-BRG-LXL', 2400.00, 3000.00, 950.00, 650, true, 5);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000014', 'https://images.unsplash.com/photo-1590735213920-68192a487bc2?w=800', 'Emerald silk caftan with hand embroidery', 0, true),
  ('f0000000-0000-0000-0000-000000000014', 'https://images.unsplash.com/photo-1594897030264-ab7d87efc473?w=800', 'Tarz fassi embroidery close-up detail', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000014', 'e0000000-0000-0000-0000-000000000033'),
  ('f0000000-0000-0000-0000-000000000014', 'e0000000-0000-0000-0000-000000000003');

-- =============================================
-- 15. Rose Water - Argane Naturel
-- =============================================
INSERT INTO products (id, brand_id, name, slug, sku, description, short_description, status, is_featured, meta_title, meta_description) VALUES
  ('f0000000-0000-0000-0000-000000000015', 'd0000000-0000-0000-0000-000000000006',
   'Rose Water – Distilled Kelaat M''Gouna',
   'rose-water-distilled-kelaat-mgouna',
   'ARG-RSE-001',
   'Pure rose water distilled from Damask roses harvested in the Valley of Roses (Kelaat M''Gouna) during the spring rose festival. Steam-distilled using traditional copper alembics to preserve the delicate fragrance and beneficial properties. Use as a facial toner, hair mist, natural perfume, or in cooking and pastries. The roses are handpicked at dawn when their fragrance is most concentrated.',
   'Pure distilled rose water from the Valley of Roses, Kelaat M''Gouna.',
   'active', false,
   'Moroccan Rose Water – Pure Distilled from Kelaat M''Gouna',
   'Pure steam-distilled rose water from Morocco''s Valley of Roses. Natural toner, mist, and fragrance. Handpicked Damask roses.'
  );

INSERT INTO product_variants (id, product_id, name, sku, price, compare_at_price, cost_price, weight_grams, is_active, sort_order) VALUES
  ('f1000000-0000-0000-0000-000000000141', 'f0000000-0000-0000-0000-000000000015', '100ml Spray', 'ARG-RSE-001-100', 65.00, NULL, 18.00, 150, true, 0),
  ('f1000000-0000-0000-0000-000000000142', 'f0000000-0000-0000-0000-000000000015', '250ml Bottle', 'ARG-RSE-001-250', 120.00, 150.00, 35.00, 310, true, 1),
  ('f1000000-0000-0000-0000-000000000143', 'f0000000-0000-0000-0000-000000000015', '500ml Bottle', 'ARG-RSE-001-500', 200.00, 250.00, 60.00, 580, true, 2);

INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary) VALUES
  ('f0000000-0000-0000-0000-000000000015', 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=800', 'Rose water glass bottle with rose petals', 0, true),
  ('f0000000-0000-0000-0000-000000000015', 'https://images.unsplash.com/photo-1490750967868-88aa4f44baee?w=800', 'Damask roses in the Valley of Roses', 1, false);

INSERT INTO product_categories (product_id, category_id) VALUES
  ('f0000000-0000-0000-0000-000000000015', 'e0000000-0000-0000-0000-000000000006');
