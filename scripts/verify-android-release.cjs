// Inspect the actual DEX methods: JavaScript export tests cannot detect R8
// removing constructors that AndroidX creates through reflection at startup.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const required = [
  'Landroidx/work/impl/WorkDatabase_Impl;',
  'Landroidx/work/OverwritingInputMerger;',
  'Landroidx/work/ArrayCreatingInputMerger;',
];

function zipEntries(buffer) {
  let end = buffer.length - 22;
  const minimum = Math.max(0, buffer.length - 65557);
  while (
    end >= minimum &&
    (buffer.readUInt32LE(end) !== 0x06054b50 ||
      end + 22 + buffer.readUInt16LE(end + 20) !== buffer.length)
  )
    end--;
  if (end < minimum) throw new Error('El archivo no es un APK/AAB ZIP válido.');
  const entries = [];
  let cursor = buffer.readUInt32LE(end + 16);
  const count = buffer.readUInt16LE(end + 10);
  for (let index = 0; index < count; index++) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error('Directorio ZIP inválido.');
    const method = buffer.readUInt16LE(cursor + 10);
    const size = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const offset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    entries.push({
      name,
      read() {
        if (buffer.readUInt32LE(offset) !== 0x04034b50) throw new Error('Entrada ZIP inválida.');
        const start =
          offset + 30 + buffer.readUInt16LE(offset + 26) + buffer.readUInt16LE(offset + 28);
        const bytes = buffer.subarray(start, start + size);
        if (method === 0) return bytes;
        if (method === 8) return zlib.inflateRawSync(bytes);
        throw new Error('Compresión ZIP no compatible.');
      },
    });
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function inspectDex(buffer, findings) {
  if (buffer.toString('ascii', 0, 4) !== 'dex\n') throw new Error('Archivo DEX inválido.');
  const u32 = (offset) => buffer.readUInt32LE(offset);
  const strings = u32(0x3c);
  const types = u32(0x44);
  const protos = u32(0x4c);
  const methods = u32(0x5c);
  let cursor = 0;
  function uleb() {
    let value = 0;
    let shift = 0;
    for (;;) {
      const byte = buffer[cursor++];
      if (byte === undefined || shift > 28) throw new Error('Datos DEX truncados.');
      value += (byte & 0x7f) * 2 ** shift;
      if (!(byte & 0x80)) return value;
      shift += 7;
    }
  }
  function string(index) {
    const saved = cursor;
    cursor = u32(strings + index * 4);
    uleb();
    const finish = buffer.indexOf(0, cursor);
    if (finish < 0) throw new Error('Cadena DEX truncada.');
    const value = buffer.toString('utf8', cursor, finish);
    cursor = saved;
    return value;
  }
  const classCount = u32(0x60);
  const classes = u32(0x64);
  for (let index = 0; index < classCount; index++) {
    const definition = classes + index * 32;
    const descriptor = string(u32(types + u32(definition) * 4));
    if (!required.includes(descriptor)) continue;
    const result = findings.get(descriptor);
    result.present = true;
    cursor = u32(definition + 24);
    if (!cursor) continue;
    const staticFields = uleb();
    const instanceFields = uleb();
    const directMethods = uleb();
    uleb(); // Virtual methods cannot be constructors.
    for (let field = 0; field < staticFields + instanceFields; field++) {
      uleb();
      uleb();
    }
    let methodIndex = 0;
    for (let method = 0; method < directMethods; method++) {
      methodIndex += uleb();
      uleb(); // Access flags.
      uleb(); // Code offset.
      const id = methods + methodIndex * 8;
      if (string(u32(id + 4)) !== '<init>') continue;
      const proto = buffer.readUInt16LE(id + 2);
      const parameters = u32(protos + proto * 12 + 8);
      if (!parameters || !u32(parameters)) result.noArgConstructor = true;
    }
  }
}

function main() {
  if (
    !process.argv[2] &&
    process.env.EAS_BUILD_PLATFORM &&
    process.env.EAS_BUILD_PLATFORM !== 'android'
  ) {
    console.log(JSON.stringify({ skipped: 'Not an Android build' }));
    return;
  }
  const target =
    process.argv[2] ||
    [
      'android/app/build/outputs/apk/release/app-release.apk',
      'android/app/build/outputs/bundle/release/app-release.aab',
      'android/app/build/outputs/apk/debug/app-debug.apk',
    ].find((file) => fs.existsSync(file));
  if (!target) throw new Error('Indica el APK/AAB de Android que quieres comprobar.');
  const entries = zipEntries(fs.readFileSync(target));
  const findings = new Map(
    required.map((name) => [
      name,
      { class: name.slice(1, -1).replaceAll('/', '.'), present: false, noArgConstructor: false },
    ]),
  );
  const dex = entries.filter((entry) => /(^|\/)classes\d*\.dex$/.test(entry.name));
  if (!dex.length) throw new Error('El APK/AAB no contiene archivos DEX.');
  for (const entry of dex) inspectDex(entry.read(), findings);
  const results = [...findings.values()];
  const passed = results.every((result) => result.present && result.noArgConstructor);
  console.log(
    JSON.stringify(
      { artifact: path.basename(target), dexFiles: dex.length, passed, constructors: results },
      null,
      2,
    ),
  );
  if (!passed)
    throw new Error('Faltan constructores nativos necesarios para arrancar WorkManager.');
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
