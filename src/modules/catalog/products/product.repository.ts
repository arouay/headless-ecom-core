import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../../container';
import type { UUID } from '../../../shared/types/common';
import { getOffset } from '../../../shared/utils/pagination';
import { generateSlug } from '../../../shared/utils/slug';
import type {
  Product,
  ProductVariant,
  ProductImage,
  ProductAttribute,
  ProductDetail,
  ProductSearchParams,
} from './product.model';
import type {
  CreateProductInput,
  UpdateProductInput,
  CreateVariantInput,
  UpdateVariantInput,
  CreateImageInput,
  UpdateImageInput,
} from './product.validation';

@injectable()
export class ProductRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async search(params: ProductSearchParams): Promise<{ data: Product[]; total: number }> {
    const conditions: string[] = ["p.status = 'active'"];
    const values: unknown[] = [];
    let paramIndex = 1;

    let selectRank = '';
    let orderBy = 'p.created_at DESC';

    if (params.q) {
      conditions.push(
        `(p.search_vector @@ plainto_tsquery('english', $${paramIndex}) OR p.name ILIKE $${paramIndex + 1})`,
      );
      selectRank = `, ts_rank(p.search_vector, plainto_tsquery('english', $${paramIndex})) AS rank`;
      values.push(params.q, `%${params.q}%`);
      paramIndex += 2;
      orderBy = 'rank DESC, p.created_at DESC';
    }

    if (params.category) {
      conditions.push(
        `EXISTS (
          SELECT 1 FROM product_categories pc
          INNER JOIN categories cat ON pc.category_id = cat.id
          WHERE pc.product_id = p.id AND cat.slug = $${paramIndex++}
        )`,
      );
      values.push(params.category);
    }

    if (params.brand) {
      conditions.push(
        `EXISTS (
          SELECT 1 FROM brands b
          WHERE b.id = p.brand_id AND b.slug = $${paramIndex++}
        )`,
      );
      values.push(params.brand);
    }

    if (params.min_price !== undefined) {
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.price >= $${paramIndex++})`,
      );
      values.push(params.min_price);
    }

    if (params.max_price !== undefined) {
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.price <= $${paramIndex++})`,
      );
      values.push(params.max_price);
    }

    if (params.is_featured !== undefined) {
      conditions.push(`p.is_featured = $${paramIndex++}`);
      values.push(params.is_featured);
    }

    if (params.sort) {
      switch (params.sort) {
        case 'price_asc':
          orderBy = '(SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.id) ASC';
          break;
        case 'price_desc':
          orderBy = '(SELECT MAX(pv.price) FROM product_variants pv WHERE pv.product_id = p.id) DESC';
          break;
        case 'name_asc':
          orderBy = 'p.name ASC';
          break;
        case 'name_desc':
          orderBy = 'p.name DESC';
          break;
        case 'newest':
          orderBy = 'p.created_at DESC';
          break;
        case 'oldest':
          orderBy = 'p.created_at ASC';
          break;
        case 'featured':
          orderBy = 'p.is_featured DESC, p.created_at DESC';
          break;
      }
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.pool.query(`SELECT COUNT(*) FROM products p ${where}`, values);
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = getOffset({ page: params.page, limit: params.limit });
    const dataResult = await this.pool.query<Product>(
      `SELECT p.*${selectRank}
       FROM products p
       ${where}
       ORDER BY ${orderBy}
       LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...values, params.limit, offset],
    );

    const enriched = await this.enrichProducts(dataResult.rows);
    return { data: enriched, total };
  }

  async findAll(params: ProductSearchParams): Promise<{ data: Product[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    let selectRank = '';
    let orderBy = 'p.created_at DESC';

    if (params.q) {
      conditions.push(
        `(p.search_vector @@ plainto_tsquery('english', $${paramIndex}) OR p.name ILIKE $${paramIndex + 1})`,
      );
      selectRank = `, ts_rank(p.search_vector, plainto_tsquery('english', $${paramIndex})) AS rank`;
      values.push(params.q, `%${params.q}%`);
      paramIndex += 2;
      orderBy = 'rank DESC, p.created_at DESC';
    }

    if (params.status) {
      conditions.push(`p.status = $${paramIndex++}`);
      values.push(params.status);
    }

    if (params.category) {
      conditions.push(
        `EXISTS (
          SELECT 1 FROM product_categories pc
          INNER JOIN categories cat ON pc.category_id = cat.id
          WHERE pc.product_id = p.id AND cat.slug = $${paramIndex++}
        )`,
      );
      values.push(params.category);
    }

    if (params.brand) {
      conditions.push(
        `EXISTS (
          SELECT 1 FROM brands b
          WHERE b.id = p.brand_id AND b.slug = $${paramIndex++}
        )`,
      );
      values.push(params.brand);
    }

    if (params.min_price !== undefined) {
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.price >= $${paramIndex++})`,
      );
      values.push(params.min_price);
    }

    if (params.max_price !== undefined) {
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.price <= $${paramIndex++})`,
      );
      values.push(params.max_price);
    }

    if (params.is_featured !== undefined) {
      conditions.push(`p.is_featured = $${paramIndex++}`);
      values.push(params.is_featured);
    }

    if (params.sort) {
      switch (params.sort) {
        case 'price_asc':
          orderBy = '(SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.id) ASC';
          break;
        case 'price_desc':
          orderBy = '(SELECT MAX(pv.price) FROM product_variants pv WHERE pv.product_id = p.id) DESC';
          break;
        case 'name_asc':
          orderBy = 'p.name ASC';
          break;
        case 'name_desc':
          orderBy = 'p.name DESC';
          break;
        case 'newest':
          orderBy = 'p.created_at DESC';
          break;
        case 'oldest':
          orderBy = 'p.created_at ASC';
          break;
        case 'featured':
          orderBy = 'p.is_featured DESC, p.created_at DESC';
          break;
      }
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.pool.query(`SELECT COUNT(*) FROM products p ${where}`, values);
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = getOffset({ page: params.page, limit: params.limit });
    const dataResult = await this.pool.query<Product>(
      `SELECT p.*${selectRank}
       FROM products p
       ${where}
       ORDER BY ${orderBy}
       LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...values, params.limit, offset],
    );

    const enriched = await this.enrichProducts(dataResult.rows);
    return { data: enriched, total };
  }

  async findBySlug(slug: string): Promise<ProductDetail | null> {
    const { rows: products } = await this.pool.query<Product>('SELECT * FROM products WHERE slug = $1', [slug]);

    if (products.length === 0) return null;

    return this.loadProductDetail(products[0]);
  }

  async findById(id: UUID): Promise<ProductDetail | null> {
    const { rows: products } = await this.pool.query<Product>('SELECT * FROM products WHERE id = $1', [id]);

    if (products.length === 0) return null;

    return this.loadProductDetail(products[0]);
  }

  async create(data: CreateProductInput): Promise<Product> {
    const slug = generateSlug(data.name);
    const { rows } = await this.pool.query<Product>(
      `INSERT INTO products (
        name, slug, description, short_description, sku,
        brand_id, status, is_featured, meta_title, meta_description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        data.name,
        slug,
        data.description || null,
        data.short_description || null,
        data.sku || null,
        data.brand_id || null,
        data.status || 'draft',
        data.is_featured || false,
        data.meta_title || null,
        data.meta_description || null,
      ],
    );

    if (data.category_ids && data.category_ids.length > 0) {
      await this.setCategories(rows[0].id, data.category_ids);
    }

    return rows[0];
  }

  async update(id: UUID, data: UpdateProductInput): Promise<Product | null> {
    const existing = await this.pool.query('SELECT id FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) return null;

    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(data.name);
      fields.push(`slug = $${paramIndex++}`);
      values.push(generateSlug(data.name));
    }
    if (data.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(data.description);
    }
    if (data.short_description !== undefined) {
      fields.push(`short_description = $${paramIndex++}`);
      values.push(data.short_description);
    }
    if (data.sku !== undefined) {
      fields.push(`sku = $${paramIndex++}`);
      values.push(data.sku);
    }
    if (data.brand_id !== undefined) {
      fields.push(`brand_id = $${paramIndex++}`);
      values.push(data.brand_id);
    }
    if (data.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      values.push(data.status);
    }
    if (data.is_featured !== undefined) {
      fields.push(`is_featured = $${paramIndex++}`);
      values.push(data.is_featured);
    }
    if (data.meta_title !== undefined) {
      fields.push(`meta_title = $${paramIndex++}`);
      values.push(data.meta_title);
    }
    if (data.meta_description !== undefined) {
      fields.push(`meta_description = $${paramIndex++}`);
      values.push(data.meta_description);
    }

    if (fields.length > 0) {
      fields.push('updated_at = NOW()');
      values.push(id);

      const { rows } = await this.pool.query<Product>(
        `UPDATE products SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values,
      );

      if (data.category_ids !== undefined) {
        await this.setCategories(id, data.category_ids);
      }

      return rows[0] || null;
    }

    if (data.category_ids !== undefined) {
      await this.setCategories(id, data.category_ids);
    }

    const { rows } = await this.pool.query<Product>('SELECT * FROM products WHERE id = $1', [id]);
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM products WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async addVariant(productId: UUID, data: CreateVariantInput): Promise<ProductVariant> {
    const { rows } = await this.pool.query<ProductVariant>(
      `INSERT INTO product_variants (
        product_id, name, sku, barcode, price, compare_at_price, cost_price,
        weight_grams, is_active, sort_order
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        productId,
        data.name,
        data.sku,
        data.barcode || null,
        data.price,
        data.compare_at_price || null,
        data.cost_price || null,
        data.weight_grams || null,
        data.is_active ?? true,
        data.sort_order ?? 0,
      ],
    );
    return rows[0];
  }

  async updateVariant(variantId: UUID, data: UpdateVariantInput): Promise<ProductVariant | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(data.name);
    }
    if (data.sku !== undefined) {
      fields.push(`sku = $${paramIndex++}`);
      values.push(data.sku);
    }
    if (data.price !== undefined) {
      fields.push(`price = $${paramIndex++}`);
      values.push(data.price);
    }
    if (data.compare_at_price !== undefined) {
      fields.push(`compare_at_price = $${paramIndex++}`);
      values.push(data.compare_at_price);
    }
    if (data.cost_price !== undefined) {
      fields.push(`cost_price = $${paramIndex++}`);
      values.push(data.cost_price);
    }
    if (data.barcode !== undefined) {
      fields.push(`barcode = $${paramIndex++}`);
      values.push(data.barcode);
    }
    if (data.weight_grams !== undefined) {
      fields.push(`weight_grams = $${paramIndex++}`);
      values.push(data.weight_grams);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(data.is_active);
    }
    if (data.sort_order !== undefined) {
      fields.push(`sort_order = $${paramIndex++}`);
      values.push(data.sort_order);
    }

    if (fields.length === 0) {
      const { rows } = await this.pool.query<ProductVariant>('SELECT * FROM product_variants WHERE id = $1', [
        variantId,
      ]);
      return rows[0] || null;
    }

    fields.push('updated_at = NOW()');
    values.push(variantId);

    const { rows } = await this.pool.query<ProductVariant>(
      `UPDATE product_variants SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values,
    );
    return rows[0] || null;
  }

  async deleteVariant(variantId: UUID): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM product_variants WHERE id = $1', [variantId]);
    return (result.rowCount ?? 0) > 0;
  }

  async addImage(productId: UUID, data: CreateImageInput): Promise<ProductImage> {
    // If this image is primary, unset other primaries
    if (data.is_primary) {
      await this.pool.query('UPDATE product_images SET is_primary = false WHERE product_id = $1', [productId]);
    }

    const { rows } = await this.pool.query<ProductImage>(
      `INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [productId, data.url, data.alt_text || null, data.sort_order ?? 0, data.is_primary ?? false],
    );
    return rows[0];
  }

  async updateImage(productId: UUID, imageId: UUID, data: UpdateImageInput): Promise<ProductImage | null> {
    if (data.is_primary) {
      await this.pool.query('UPDATE product_images SET is_primary = false WHERE product_id = $1', [productId]);
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.alt_text !== undefined) {
      fields.push(`alt_text = $${paramIndex++}`);
      values.push(data.alt_text);
    }
    if (data.sort_order !== undefined) {
      fields.push(`sort_order = $${paramIndex++}`);
      values.push(data.sort_order);
    }
    if (data.is_primary !== undefined) {
      fields.push(`is_primary = $${paramIndex++}`);
      values.push(data.is_primary);
    }

    if (fields.length === 0) {
      const { rows } = await this.pool.query<ProductImage>('SELECT * FROM product_images WHERE id = $1', [imageId]);
      return rows[0] || null;
    }

    values.push(imageId);
    const { rows } = await this.pool.query<ProductImage>(
      `UPDATE product_images SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values,
    );
    return rows[0] || null;
  }

  async deleteImage(imageId: UUID): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM product_images WHERE id = $1', [imageId]);
    return (result.rowCount ?? 0) > 0;
  }

  async setCategories(productId: UUID, categoryIds: string[]): Promise<void> {
    await this.pool.query('DELETE FROM product_categories WHERE product_id = $1', [productId]);

    if (categoryIds.length === 0) return;

    const valueStrings: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    for (const categoryId of categoryIds) {
      valueStrings.push(`($${paramIndex++}, $${paramIndex++})`);
      values.push(productId, categoryId);
    }

    await this.pool.query(
      `INSERT INTO product_categories (product_id, category_id) VALUES ${valueStrings.join(', ')}`,
      values,
    );
  }

  async findVariantsByProductSlug(slug: string): Promise<ProductVariant[]> {
    const { rows } = await this.pool.query<ProductVariant>(
      `SELECT pv.* FROM product_variants pv
       INNER JOIN products p ON pv.product_id = p.id
       WHERE p.slug = $1 AND pv.is_active = true
       ORDER BY pv.sort_order ASC, pv.name ASC`,
      [slug],
    );
    return rows;
  }

  private async enrichProducts(products: Product[]): Promise<ProductDetail[]> {
    if (products.length === 0) return [];

    const ids = products.map((p) => p.id);
    const brandIds = [...new Set(products.map((p) => p.brand_id).filter(Boolean))] as string[];

    const [variants, images, categories, brands] = await Promise.all([
      this.pool.query<ProductVariant>(
        `SELECT * FROM product_variants WHERE product_id = ANY($1) ORDER BY sort_order ASC, name ASC`,
        [ids],
      ),
      this.pool.query<ProductImage>(
        `SELECT * FROM product_images WHERE product_id = ANY($1) ORDER BY sort_order ASC`,
        [ids],
      ),
      this.pool.query<{ product_id: string; id: string; name: string; slug: string }>(
        `SELECT pc.product_id, c.id, c.name, c.slug FROM categories c
         INNER JOIN product_categories pc ON c.id = pc.category_id
         WHERE pc.product_id = ANY($1)
         ORDER BY c.name ASC`,
        [ids],
      ),
      brandIds.length > 0
        ? this.pool.query<{ id: string; name: string; slug: string }>(
            `SELECT id, name, slug FROM brands WHERE id = ANY($1)`,
            [brandIds],
          )
        : Promise.resolve({ rows: [] as { id: string; name: string; slug: string }[] }),
    ]);

    const variantsByProduct = new Map<string, ProductVariant[]>();
    for (const v of variants.rows) {
      const arr = variantsByProduct.get(v.product_id) ?? [];
      arr.push(v);
      variantsByProduct.set(v.product_id, arr);
    }

    const imagesByProduct = new Map<string, ProductImage[]>();
    for (const img of images.rows) {
      const arr = imagesByProduct.get(img.product_id) ?? [];
      arr.push(img);
      imagesByProduct.set(img.product_id, arr);
    }

    const categoriesByProduct = new Map<string, { id: string; name: string; slug: string }[]>();
    for (const row of categories.rows) {
      const arr = categoriesByProduct.get(row.product_id) ?? [];
      arr.push({ id: row.id, name: row.name, slug: row.slug });
      categoriesByProduct.set(row.product_id, arr);
    }

    const brandsById = new Map<string, { id: string; name: string; slug: string }>();
    for (const b of brands.rows) {
      brandsById.set(b.id, b);
    }

    return products.map((p) => ({
      ...p,
      variants: variantsByProduct.get(p.id) ?? [],
      images: imagesByProduct.get(p.id) ?? [],
      attributes: [],
      categories: categoriesByProduct.get(p.id) ?? [],
      brand: p.brand_id ? brandsById.get(p.brand_id) ?? null : null,
    }));
  }

  private async loadProductDetail(product: Product): Promise<ProductDetail> {
    const [variants, images, attributes, categories, brand] = await Promise.all([
      this.pool.query<ProductVariant>(
        'SELECT * FROM product_variants WHERE product_id = $1 ORDER BY sort_order ASC, name ASC',
        [product.id],
      ),
      this.pool.query<ProductImage>('SELECT * FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC', [
        product.id,
      ]),
      this.pool.query<ProductAttribute>(
        `SELECT pa.* FROM product_attributes pa
         INNER JOIN product_variants pv ON pa.variant_id = pv.id
         WHERE pv.product_id = $1
         ORDER BY pa.attribute_name ASC`,
        [product.id],
      ),
      this.pool.query<{ id: string; name: string; slug: string }>(
        `SELECT c.id, c.name, c.slug FROM categories c
         INNER JOIN product_categories pc ON c.id = pc.category_id
         WHERE pc.product_id = $1
         ORDER BY c.name ASC`,
        [product.id],
      ),
      product.brand_id
        ? this.pool.query<{ id: string; name: string; slug: string }>(
            'SELECT id, name, slug FROM brands WHERE id = $1',
            [product.brand_id],
          )
        : Promise.resolve({ rows: [] }),
    ]);

    return {
      ...product,
      variants: variants.rows,
      images: images.rows,
      attributes: attributes.rows,
      categories: categories.rows,
      brand: brand.rows[0] || null,
    };
  }
}
