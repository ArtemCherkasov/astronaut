// Level geometry. Mirrors PLATFORMS in tools/build_tower.py - keep in sync,
// tools/check_geometry.py verifies the art against this file.
App.levels = App.levels || {};

App.levels.level1 = {
	name: "Level 1",
	width: 1600,
	height: 1280,
	groundY: 1232,
	ceilingY: 40,
	background: "tower",
	spawnX: 200,

	// y is the walkable surface, height is only the slab thickness.
	platforms: [
		{ x: 0, y: 1232, width: 1600, height: 48, oneWay: false },
		{ x: 120, y: 1032, width: 420, height: 48, oneWay: true },
		{ x: 620, y: 832, width: 440, height: 48, oneWay: true },
		{ x: 160, y: 632, width: 400, height: 48, oneWay: true },
		{ x: 640, y: 432, width: 440, height: 48, oneWay: true },
		{ x: 180, y: 232, width: 400, height: 48, oneWay: true }
	]
};
