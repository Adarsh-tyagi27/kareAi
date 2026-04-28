const parsePagination = (req, defaultLimit = 20) => {
  const limit = Number(req.query.limit);
  const offset = Number(req.query.offset);

  return {
    limit: Number.isInteger(limit) && limit > 0 ? limit : defaultLimit,
    offset: Number.isInteger(offset) && offset >= 0 ? offset : 0,
  };
};

module.exports = { parsePagination };
