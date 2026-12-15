module.exports = {
  default: {
    requireModule: ['ts-node/register'],
    require: ['src/support/**/*.ts', 'src/steps/**/*.ts'],
    paths: ['src/features/**/*.feature'],
    format: ['progress', 'html:reports/cucumber.html', 'json:reports/cucumber.json', 'message:reports/messages.ndjson'],
    tags: 'not @blocked',
    retry: Number(process.env.RETRY ?? 1),
    parallel: Number(process.env.PARALLEL) >= 1 ? Math.floor(Number(process.env.PARALLEL)) : 2
  }
};
