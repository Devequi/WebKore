import config from './playwright.config.mjs';
export default { ...config, testMatch: 'managed.cases.mjs', reporter: 'list' };
