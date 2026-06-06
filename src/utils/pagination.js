const getPaginationParams = (req) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const skip = (page - 1) * limit;
  const sortField = req.query.sort || '-createdAt';
  const sort = sortField.startsWith('-')
    ? { [sortField.slice(1)]: -1 }
    : { [sortField]: 1 };
  return { page, limit, skip, sort };
};

const buildPaginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  pages: Math.ceil(total / limit),
});

module.exports = { getPaginationParams, buildPaginationMeta };
