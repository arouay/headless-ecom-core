import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../../container';
import type { UUID, PaginationParams } from '../../../shared/types/common';
import { getOffset } from '../../../shared/utils/pagination';
import { generateSlug } from '../../../shared/utils/slug';
import type { Category, CategoryTree } from './category.model';
import type { CreateCategoryInput, UpdateCategoryInput } from './category.validation';

@injectable()
export class CategoryRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findAll(
    params: PaginationParams & { parent_id?: string; is_active?: boolean },
  ): Promise<{ data: Category[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (params.parent_id) {
      conditions.push(`parent_id = $${paramIndex++}`);
      values.push(params.parent_id);
    }

    if (params.is_active !== undefined) {
      conditions.push(`is_active = $${paramIndex++}`);
      values.push(params.is_active);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.pool.query(`SELECT COUNT(*) FROM categories ${where}`, values);
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = getOffset(params);
    const dataResult = await this.pool.query<Category>(
      `SELECT * FROM categories ${where} ORDER BY sort_order ASC, name ASC LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...values, params.limit, offset],
    );

    return { data: dataResult.rows, total };
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const { rows } = await this.pool.query<Category>('SELECT * FROM categories WHERE slug = $1', [slug]);
    return rows[0] || null;
  }

  async findById(id: UUID): Promise<Category | null> {
    const { rows } = await this.pool.query<Category>('SELECT * FROM categories WHERE id = $1', [id]);
    return rows[0] || null;
  }

  async create(data: CreateCategoryInput): Promise<Category> {
    const slug = generateSlug(data.name);
    const { rows } = await this.pool.query<Category>(
      `INSERT INTO categories (name, slug, description, image_url, parent_id, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        data.name,
        slug,
        data.description || null,
        data.image_url || null,
        data.parent_id || null,
        data.sort_order ?? 0,
        data.is_active ?? true,
      ],
    );
    return rows[0];
  }

  async update(id: UUID, data: UpdateCategoryInput): Promise<Category | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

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
    if (data.image_url !== undefined) {
      fields.push(`image_url = $${paramIndex++}`);
      values.push(data.image_url);
    }
    if (data.parent_id !== undefined) {
      fields.push(`parent_id = $${paramIndex++}`);
      values.push(data.parent_id);
    }
    if (data.sort_order !== undefined) {
      fields.push(`sort_order = $${paramIndex++}`);
      values.push(data.sort_order);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(data.is_active);
    }

    if (fields.length === 0) return existing;

    fields.push('updated_at = NOW()');
    values.push(id);

    const { rows } = await this.pool.query<Category>(
      `UPDATE categories SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values,
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM categories WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async findByParentId(parentId: UUID | null): Promise<Category[]> {
    if (parentId === null) {
      const { rows } = await this.pool.query<Category>(
        'SELECT * FROM categories WHERE parent_id IS NULL ORDER BY sort_order ASC, name ASC',
      );
      return rows;
    }
    const { rows } = await this.pool.query<Category>(
      'SELECT * FROM categories WHERE parent_id = $1 ORDER BY sort_order ASC, name ASC',
      [parentId],
    );
    return rows;
  }

  async getTree(): Promise<CategoryTree[]> {
    const { rows } = await this.pool.query<Category>(
      `WITH RECURSIVE category_tree AS (
         SELECT *, 0 AS depth
         FROM categories
         WHERE parent_id IS NULL AND is_active = true
         UNION ALL
         SELECT c.*, ct.depth + 1
         FROM categories c
         INNER JOIN category_tree ct ON c.parent_id = ct.id
         WHERE c.is_active = true
       )
       SELECT * FROM category_tree ORDER BY depth ASC, sort_order ASC, name ASC`,
    );

    return this.buildTree(rows);
  }

  async findProductsByCategory(
    categoryId: UUID,
    params: PaginationParams,
  ): Promise<{ data: unknown[]; total: number }> {
    const offset = getOffset(params);

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM products p
       INNER JOIN product_categories pc ON p.id = pc.product_id
       WHERE pc.category_id = $1 AND p.status = 'active'`,
      [categoryId],
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows: products } = await this.pool.query(
      `SELECT p.*
       FROM products p
       INNER JOIN product_categories pc ON p.id = pc.product_id
       WHERE pc.category_id = $1 AND p.status = 'active'
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [categoryId, params.limit, offset],
    );

    if (products.length === 0) return { data: [], total };

    const ids = products.map((p: any) => p.id);
    const brandIds = [...new Set(products.map((p: any) => p.brand_id).filter(Boolean))] as string[];

    const [variants, images, categories, brands] = await Promise.all([
      this.pool.query(
        `SELECT * FROM product_variants WHERE product_id = ANY($1) ORDER BY sort_order ASC, name ASC`,
        [ids],
      ),
      this.pool.query(
        `SELECT * FROM product_images WHERE product_id = ANY($1) ORDER BY sort_order ASC`,
        [ids],
      ),
      this.pool.query(
        `SELECT pc.product_id, c.id, c.name, c.slug FROM categories c
         INNER JOIN product_categories pc ON c.id = pc.category_id
         WHERE pc.product_id = ANY($1) ORDER BY c.name ASC`,
        [ids],
      ),
      brandIds.length > 0
        ? this.pool.query(`SELECT id, name, slug FROM brands WHERE id = ANY($1)`, [brandIds])
        : Promise.resolve({ rows: [] }),
    ]);

    const variantsByProduct = new Map<string, any[]>();
    for (const v of variants.rows) {
      const arr = variantsByProduct.get(v.product_id) ?? [];
      arr.push(v);
      variantsByProduct.set(v.product_id, arr);
    }

    const imagesByProduct = new Map<string, any[]>();
    for (const img of images.rows) {
      const arr = imagesByProduct.get(img.product_id) ?? [];
      arr.push(img);
      imagesByProduct.set(img.product_id, arr);
    }

    const categoriesByProduct = new Map<string, any[]>();
    for (const row of categories.rows) {
      const arr = categoriesByProduct.get(row.product_id) ?? [];
      arr.push({ id: row.id, name: row.name, slug: row.slug });
      categoriesByProduct.set(row.product_id, arr);
    }

    const brandsById = new Map<string, any>();
    for (const b of brands.rows) {
      brandsById.set(b.id, b);
    }

    const enriched = products.map((p: any) => ({
      ...p,
      variants: variantsByProduct.get(p.id) ?? [],
      images: imagesByProduct.get(p.id) ?? [],
      categories: categoriesByProduct.get(p.id) ?? [],
      brand: p.brand_id ? brandsById.get(p.brand_id) ?? null : null,
    }));

    return { data: enriched, total };
  }

  private buildTree(flatCategories: Category[]): CategoryTree[] {
    const map = new Map<string, CategoryTree>();
    const roots: CategoryTree[] = [];

    for (const cat of flatCategories) {
      map.set(cat.id, { ...cat, children: [] });
    }

    for (const cat of flatCategories) {
      const node = map.get(cat.id)!;
      if (cat.parent_id && map.has(cat.parent_id)) {
        map.get(cat.parent_id)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }
}
