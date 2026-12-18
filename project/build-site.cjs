const {buildSync}=require('esbuild')
const fs=require('node:fs')
process.chdir(__dirname)
const {outputFiles}=buildSync({
 absWorkingDir:__dirname,entryPoints:['site.js'],bundle:true,minify:true,target:'es2020',write:false,
 banner:{js:'/*! Three.js | MIT | see three-LICENSE.txt */'}
})
// Strip trailing spaces from the embedded GLSL for clean generated diffs.
fs.writeFileSync('../docs/coast.js',outputFiles[0].text.replace(/[ \t]+$/gm,''))
