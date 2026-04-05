-- Seed: Product categories for Moroccan artisanal goods

-- Top-level categories
INSERT INTO categories (id, name, slug, description, sort_order, is_active) VALUES
  ('e0000000-0000-0000-0000-000000000001', 'Leather Goods', 'leather-goods', 'Handcrafted leather bags, poufs, shoes, and accessories from the tanneries of Fez.', 1, true),
  ('e0000000-0000-0000-0000-000000000002', 'Ceramics & Pottery', 'ceramics-pottery', 'Hand-painted Fassi ceramics, zellige tiles, and traditional Moroccan pottery.', 2, true),
  ('e0000000-0000-0000-0000-000000000003', 'Textiles & Rugs', 'textiles-rugs', 'Handwoven Berber rugs, blankets, caftans, and traditional Moroccan fabrics.', 3, true),
  ('e0000000-0000-0000-0000-000000000004', 'Woodwork', 'woodwork', 'Carved cedarwood, thuya wood boxes, and traditional painted furniture.', 4, true),
  ('e0000000-0000-0000-0000-000000000005', 'Metalwork & Lighting', 'metalwork-lighting', 'Hand-hammered brass lanterns, copper trays, and decorative metalwork.', 5, true),
  ('e0000000-0000-0000-0000-000000000006', 'Beauty & Wellness', 'beauty-wellness', 'Argan oil, black soap, rose water, and natural beauty products from Morocco.', 6, true),
  ('e0000000-0000-0000-0000-000000000007', 'Home Decor', 'home-decor', 'Moroccan decorative items — mirrors, poufs, cushions, and wall art.', 7, true)
ON CONFLICT (slug) DO NOTHING;

-- Sub-categories
INSERT INTO categories (id, parent_id, name, slug, description, sort_order, is_active) VALUES
  -- Leather sub-categories
  ('e0000000-0000-0000-0000-000000000011', 'e0000000-0000-0000-0000-000000000001', 'Bags & Handbags', 'bags-handbags', 'Handstitched leather bags, clutches, and travel bags.', 1, true),
  ('e0000000-0000-0000-0000-000000000012', 'e0000000-0000-0000-0000-000000000001', 'Poufs & Ottomans', 'poufs-ottomans', 'Moroccan leather poufs, hand-stitched with traditional patterns.', 2, true),
  ('e0000000-0000-0000-0000-000000000013', 'e0000000-0000-0000-0000-000000000001', 'Babouche Slippers', 'babouche-slippers', 'Traditional Moroccan leather slippers in vibrant colors.', 3, true),
  -- Ceramics sub-categories
  ('e0000000-0000-0000-0000-000000000021', 'e0000000-0000-0000-0000-000000000002', 'Plates & Bowls', 'plates-bowls', 'Hand-painted serving plates, bowls, and tagine dishes.', 1, true),
  ('e0000000-0000-0000-0000-000000000022', 'e0000000-0000-0000-0000-000000000002', 'Zellige Tiles', 'zellige-tiles', 'Hand-cut mosaic tiles for walls, floors, and tabletops.', 2, true),
  -- Textiles sub-categories
  ('e0000000-0000-0000-0000-000000000031', 'e0000000-0000-0000-0000-000000000003', 'Berber Rugs', 'berber-rugs', 'Handknotted wool rugs from the Atlas mountains.', 1, true),
  ('e0000000-0000-0000-0000-000000000032', 'e0000000-0000-0000-0000-000000000003', 'Blankets & Throws', 'blankets-throws', 'Handwoven cotton and wool blankets with Berber motifs.', 2, true),
  ('e0000000-0000-0000-0000-000000000033', 'e0000000-0000-0000-0000-000000000003', 'Caftans & Djellabas', 'caftans-djellabas', 'Traditional Moroccan garments with hand-embroidered details.', 3, true),
  -- Metalwork sub-categories
  ('e0000000-0000-0000-0000-000000000051', 'e0000000-0000-0000-0000-000000000005', 'Lanterns & Lamps', 'lanterns-lamps', 'Pierced brass and copper lanterns casting intricate shadow patterns.', 1, true),
  ('e0000000-0000-0000-0000-000000000052', 'e0000000-0000-0000-0000-000000000005', 'Trays & Teapots', 'trays-teapots', 'Engraved silver and brass trays, teapots, and tea sets.', 2, true)
ON CONFLICT (slug) DO NOTHING;
