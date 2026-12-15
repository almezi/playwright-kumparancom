// Load the same typed config the tests use, so env parsing has one source of truth.
require('ts-node/register');
const { getConfig } = require('./src/support/config');
const { retry, parallel } = getConfig();

module.exports = {
  default: {
    requireModule: ['ts-node/register'],
    require: ['src/support/**/*.ts', 'src/steps/**/*.ts'],
    paths: ['src/features/**/*.feature'],
    format: ['progress', 'html:reports/cucumber.html', 'json:reports/cucumber.json', 'message:reports/messages.ndjson'],
    tags: 'not @blocked',
    retry,
    parallel
  }
};
