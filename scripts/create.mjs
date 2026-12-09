import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))

async function create(target) {
  const destination = path.resolve(target)
  const dependency = path.relative(destination, root).split(path.sep).join('/')
  const manifest = {
    name: 'presentation',
    private: true,
    type: 'module',
    scripts: { dev: 'vite', build: 'vite build --base ./', preview: 'vite preview' },
    dependencies: { [pkg.name]: 'file:' + dependency },
    devDependencies: {
      vite: pkg.devDependencies.vite,
      'vite-plugin-singlefile': pkg.devDependencies['vite-plugin-singlefile']
    },
    engines: pkg.engines
  }
  await mkdir(path.dirname(destination), { recursive: true })
  await mkdir(destination)
  for (const file of ['main.js', 'vite.config.js']) {
    await copyFile(path.join(root, 'example', file), path.join(destination, file))
  }
  for (const dir of ['assets', 'content']) {
    await cp(path.join(root, 'example', dir), path.join(destination, dir), { recursive: true })
  }
  const entry = await readFile(path.join(root, 'example/index.html'), 'utf8')
  await writeFile(path.join(destination, 'index.html'), entry.replace('../dist/index.html', './dist/index.html'))
  await writeFile(path.join(destination, 'package.json'), JSON.stringify(manifest, null, 2) + '\n')
  await writeFile(path.join(destination, '.npmrc'), 'install-links=true\n')
  await copyFile(path.join(root, '.gitignore'), path.join(destination, '.gitignore'))
  console.log('已创建演示项目 ' + destination)
  console.log('进入该目录后运行 npm install 和 npm run dev，在 content/ 下编写页面。')
}

if (process.argv.length !== 3) {
  console.error('用法：npm run create -- <新项目目录>')
  process.exitCode = 1
} else {
  try {
    await create(process.argv[2])
  } catch (error) {
    console.error(error.code === 'EEXIST' ? '目标目录已存在，请指定新目录。' : error.message)
    process.exitCode = 1
  }
}
