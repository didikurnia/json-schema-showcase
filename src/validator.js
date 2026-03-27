'use strict';

const Ajv = require('ajv');
const addFormats = require('ajv-formats');
const addErrors = require('ajv-errors');
const path = require('path');
const fs = require('fs');

/**
 * SchemaValidator
 *
 * Singleton AJV instance pre-loaded with all project schemas.
 * Mirrors the validation approach used in the myrobin-centralized-api NestJS backend
 * (where Zod handles DTO-level validation and JSON Schema enforces API contracts at
 * the gateway/queue-ingestion layer).
 *
 * AJV v8 chosen for:
 *  - JSON Schema Draft-07 and Draft-2019-09 support
 *  - ajv-formats for built-in format validators (uuid, date, date-time, uri, email)
 *  - ajv-errors for human-readable custom error messages
 *  - allErrors: true — collect ALL validation errors, not just the first
 */
class SchemaValidator {
  constructor() {
    this.ajv = new Ajv({
      allErrors: true,         // Report all errors, not just the first
      strict: false,           // Allow unknown keywords like $defs
      coerceTypes: false,      // Never silently coerce — fail loudly on type mismatch
      useDefaults: true,       // Apply default values defined in schema
      verbose: true,           // Include parentData in errors for richer context
    });

    // Add string format validators: date, date-time, uuid, uri, email, etc.
    addFormats(this.ajv);

    // Add custom error message support via `errorMessage` keyword
    addErrors(this.ajv);

    this._loadSchemas();
  }

  /**
   * Load all schemas from the schemas/ directory and register them with AJV.
   * Schemas reference each other by $id, so order matters: leaf schemas first.
   */
  _loadSchemas() {
    const schemasDir = path.join(__dirname, 'schemas');
    const schemaFiles = [
      'worker.schema.json',
      'payment-submission.schema.json',
      'job-partner.schema.json',
      'activity-log.schema.json',
      'sync-batch-request.schema.json',
    ];

    this.schemas = {};

    for (const file of schemaFiles) {
      const schemaPath = path.join(schemasDir, file);
      const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
      this.ajv.addSchema(schema);
      const key = file.replace('.schema.json', '');
      this.schemas[key] = schema;
      console.log(`  ✓ Loaded schema: ${schema.title} (${schema.$id})`);
    }
  }

  /**
   * Validate a data object against a named schema.
   *
   * @param {string} schemaName - e.g. 'worker', 'payment-submission'
   * @param {object} data - The payload to validate
   * @returns {{ valid: boolean, errors: Array|null, summary: string }}
   */
  validate(schemaName, data) {
    const schema = this.schemas[schemaName];
    if (!schema) {
      throw new Error(`Schema "${schemaName}" not registered. Available: ${Object.keys(this.schemas).join(', ')}`);
    }

    const validate = this.ajv.getSchema(schema.$id);
    const valid = validate(data);

    return {
      valid,
      errors: validate.errors ? this._formatErrors(validate.errors) : null,
      summary: valid
        ? `✅ Valid ${schema.title}`
        : `❌ Invalid ${schema.title} — ${validate.errors.length} error(s)`,
    };
  }

  /**
   * Format AJV errors into clean, human-readable objects.
   * This mimics what the NestJS ValidationFilter does for class-validator errors.
   */
  _formatErrors(errors) {
    return errors.map((err) => ({
      field: err.instancePath || '(root)',
      message: err.message,
      keyword: err.keyword,
      params: err.params,
      schemaPath: err.schemaPath,
    }));
  }

  /**
   * Run a named check and print results to stdout.
   * @param {string} label - Human-readable test label
   * @param {string} schemaName - Schema to validate against
   * @param {object} data - Payload to validate
   * @param {boolean} expectValid - Whether we expect this to pass or fail
   */
  runCheck(label, schemaName, data, expectValid = true) {
    const result = this.validate(schemaName, data);
    const passed = result.valid === expectValid;

    const icon = passed ? '✅ PASS' : '❌ FAIL';
    const intent = expectValid ? 'SHOULD PASS' : 'SHOULD FAIL';

    console.log(`\n  ${icon} [${intent}] ${label}`);
    console.log(`         ${result.summary}`);

    if (!result.valid && result.errors) {
      result.errors.forEach((e) => {
        console.log(`         → ${e.field}: ${e.message}`);
      });
    }

    return passed;
  }
}

module.exports = new SchemaValidator();
