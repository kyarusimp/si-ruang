module.exports = ({ config }) => {
  if (!process.env.SIRUANG_PROTOTYPE) return config;
  return {
    ...config,
    plugins: config.plugins.map((p) => (p === 'expo-router' ? ['expo-router', { asyncRoutes: { web: false } }] : p)),
  };
};
