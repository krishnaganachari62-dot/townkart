export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`);
      return res.status(400).json({
        error: 'Validation failed',
        details: issues,
      });
    }
    req.body = result.data;
    next();
  };
}
