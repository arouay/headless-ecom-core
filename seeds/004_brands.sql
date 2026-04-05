-- Seed: Artisanal Moroccan brands

INSERT INTO brands (id, name, slug, description, logo_url, is_active) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'Dar Dbagh', 'dar-dbagh', 'Traditional Fez tannery leather goods, crafted using centuries-old techniques passed down through generations of master artisans.', NULL, true),
  ('d0000000-0000-0000-0000-000000000002', 'Zellige Art', 'zellige-art', 'Hand-cut mosaic tilework and ceramics from the workshops of Fez medina, each piece shaped and glazed by hand.', NULL, true),
  ('d0000000-0000-0000-0000-000000000003', 'Fils de Soie', 'fils-de-soie', 'Handwoven textiles from the looms of Fez and Chefchaouen — silk, wool, and cotton fabrics made with ancestral weaving methods.', NULL, true),
  ('d0000000-0000-0000-0000-000000000004', 'Nqash Medina', 'nqash-medina', 'Woodwork and carved cedar from the artisans of Essaouira and Marrakech, specializing in traditional geometric patterns.', NULL, true),
  ('d0000000-0000-0000-0000-000000000005', 'Cuivre & Lumière', 'cuivre-et-lumiere', 'Hand-hammered brass and copper lanterns, trays, and decorative pieces from Marrakech souks.', NULL, true),
  ('d0000000-0000-0000-0000-000000000006', 'Argane Naturel', 'argane-naturel', 'Organic argan oil and natural beauty products made by women''s cooperatives in the Souss region.', NULL, true),
  ('d0000000-0000-0000-0000-000000000007', 'Tapis du Moyen Atlas', 'tapis-du-moyen-atlas', 'Handknotted Berber rugs and carpets from the Middle Atlas mountains, each telling a unique tribal story.', NULL, true)
ON CONFLICT (slug) DO NOTHING;
