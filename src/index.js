import * as esbuild from "esbuild";

await esbuild.build({
	entryPoints: {
		gclidder: "src/tags/gclidder/index.ts",
		consenter: "src/tags/consenter/index.ts",
	},
	entryNames: "[dir]/[name].min",
	bundle: true,
	minify: true,
	target: "es2020",
	outdir: "dist",
});
