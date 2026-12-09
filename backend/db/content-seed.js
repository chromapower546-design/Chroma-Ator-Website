/**
 * Seeds product, industry, and project content into MongoDB.
 *
 * The seed is additive and non-destructive: documents are matched on their
 * natural key and only inserted when missing. Existing records (including any
 * edits made directly in the database) are never overwritten or deleted.
 */
const { Product, Industry, Project } = require('./models');
const { PRODUCTS, INDUSTRIES, PROJECTS } = require('./content');

function uniqueKeyError(err) {
  if (!err) return false;
  if (err.code === 11000) return true;
  if (Array.isArray(err.writeErrors)) {
    return err.writeErrors.every(e => e && (e.code === 11000 || (e.err && e.err.code === 11000)));
  }
  return false;
}

async function upsertContent(Model, field, entries) {
  let inserted = 0;

  for (const { key, doc } of entries) {
    try {
      const result = await Model.updateOne(
        { [field]: key },
        { $setOnInsert: doc },
        { upsert: true }
      );
      if (result.upsertedCount) inserted += 1;
    } catch (err) {
      // Two instances booting together can race on the unique index; the
      // document is still seeded correctly, so this is not fatal.
      if (!uniqueKeyError(err)) throw err;
    }
  }

  return inserted;
}

async function seedContent({ log = true } = {}) {
  const inserted = { products: 0, industries: 0, projects: 0 };

  inserted.products = await upsertContent(
    Product,
    'slug',
    PRODUCTS.map((product, index) => ({
      key: product.slug,
      doc: { ...product, order: index },
    }))
  );

  inserted.industries = await upsertContent(
    Industry,
    'slug',
    INDUSTRIES.map((industry, index) => ({
      key: industry.slug,
      doc: { ...industry, order: index },
    }))
  );

  inserted.projects = await upsertContent(
    Project,
    'key',
    PROJECTS.map((project, index) => {
      const { id, ...rest } = project;
      return { key: id, doc: { ...rest, key: id, order: index } };
    })
  );

  if (log) {
    const total = inserted.products + inserted.industries + inserted.projects;
    if (total > 0) {
      console.log(
        `  ✓ Content seeded → ${inserted.products} products, ` +
        `${inserted.industries} industries, ${inserted.projects} projects`
      );
    }
  }

  return inserted;
}

module.exports = { seedContent };
