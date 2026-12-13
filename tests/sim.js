// Headless physics/camera harness: drives the real game loop with fixed
// 1/60 s frames and asserts jump physics, one-way slabs, drop-through, camera
// clamps and sprite-sheet indexing. Run with: node tests/sim.js

var fs = require("fs");
var path = require("path");
var vm = require("vm");
var assert = require("assert");

var stubs = require("./stubs");

var ROOT = path.join(__dirname, "..");
var FILES = [
	"js/core/settings.js",
	"js/core/utils.js",
	"js/core/input.js",
	"js/core/assets.js",
	"js/core/camera.js",
	"js/core/entity.js",
	"js/core/physics.js",
	"js/core/scene.js",
	"js/game.js",
	"js/levels/level1.js",
	"js/entities/astronaut.js",
	"js/entities/blaster.js",
	"js/scenes/level1.js",
	"js/main.js"
];

for (var f = 0; f < FILES.length; f++){
	vm.runInThisContext(fs.readFileSync(path.join(ROOT, "WebContent", FILES[f]), "utf8"), {
		filename: FILES[f]
	});
}

var assets = {
	tower: { width: 1600, height: 1280 },
	astronaut: { width: 896, height: 128 },
	blaster: { width: 32, height: 32 }
};

App.Game.start(stubs.canvas, assets);

var game = App.game;
var scene = game.scene;
var astronaut = scene.player;
var results = { passed: 0, failed: 0 };

function test(name, body){
	try {
		body();
		results.passed += 1;
		console.log("ok   " + name);
	} catch (error) {
		results.failed += 1;
		console.log("FAIL " + name + "\n     " + error.message);
	}
}

function feet(){
	return astronaut.bottom();
}

function bolts(){
	return scene.entitiesOfType("projectile");
}

function placeOn(tierIndex, x){
	var platform = scene.platforms[tierIndex];

	astronaut.x = (x === undefined) ? platform.x + 20 : x;
	astronaut.y = platform.y - astronaut.height;
	astronaut.vy = 0;
	astronaut.grounded = true;
	astronaut.platform = platform;
	astronaut.coyoteTime = 0;
	astronaut.jumpBuffer = 0;
	scene.camera.snap();
}

function releaseAll(){
	[17, 37, 38, 39, 40, 65, 68, 83].forEach(function(code){
		stubs.key(code, false);
	});
	stubs.step(1);
}

test("boot: canvas is the viewport, scene is the tower", function(){
	assert.strictEqual(stubs.canvas.width, 1024);
	assert.strictEqual(stubs.canvas.height, 640);
	assert.strictEqual(scene.width, 1600);
	assert.strictEqual(scene.height, 1280);
	assert.strictEqual(astronaut.y, scene.groundY - astronaut.height);
	assert.strictEqual(scene.entities.length, 1);
	assert.strictEqual(scene.player, astronaut);
});

test("geometry: 200 px between tiers, lower tiers are one-way", function(){
	for (var i = 1; i < scene.platforms.length; i++){
		assert.strictEqual(scene.platforms[i - 1].y - scene.platforms[i].y, 200);
	}
	assert.strictEqual(scene.platforms[0].oneWay, false);
	for (i = 1; i < scene.platforms.length; i++){
		assert.strictEqual(scene.platforms[i].oneWay, true);
	}
});

test("jump apex reaches a full tier plus margin", function(){
	placeOn(0, 200);
	stubs.key(38, true);

	var startFeet = feet();
	var minFeet = startFeet;

	for (var i = 0; i < 120; i++){
		stubs.step(1);
		minFeet = Math.min(minFeet, feet());
		if (astronaut.vy >= 0){
			break;
		}
	}
	stubs.key(38, false);

	assert.ok(startFeet - minFeet >= 224, "rise was only " + (startFeet - minFeet));
	assert.ok(startFeet - minFeet <= 300, "rise was too high: " + (startFeet - minFeet));
});

test("ground -> tier 1 through the one-way pass", function(){
	placeOn(0, 200);
	stubs.key(38, true);
	stubs.step(90);
	stubs.key(38, false);
	stubs.step(2);
	assert.ok(astronaut.grounded, "not grounded after jump");
	assert.strictEqual(feet(), 1032);
});

test("space starts a jump", function(){
	placeOn(0, 200);
	stubs.key(32, true);
	stubs.step(3);
	assert.ok(astronaut.vy < 0 && !astronaut.grounded, "space did not start a jump");
	stubs.key(32, false);
	stubs.step(140);
});

test("ctrl fires and W no longer jumps", function(){
	placeOn(0, 400);
	stubs.key(87, true);
	stubs.step(5);
	assert.strictEqual(astronaut.grounded, true, "W still jumps");
	stubs.key(87, false);

	var before = bolts().length;
	stubs.key(17, true);
	stubs.step(2);
	assert.ok(bolts().length > before, "ctrl does not fire");
	stubs.key(17, false);
	stubs.step(400);
});

test("tier 1 -> tier 2", function(){
	placeOn(1, 420);
	stubs.key(38, true);
	stubs.key(39, true);
	stubs.step(120);
	stubs.key(38, false);
	stubs.key(39, false);
	stubs.step(2);
	assert.ok(astronaut.grounded, "did not land");
	assert.strictEqual(feet(), 832, "landed at " + feet() + " x=" + astronaut.x);
});

test("tier 2 -> tier 3", function(){
	placeOn(2, 620);
	stubs.key(38, true);
	stubs.key(37, true);
	stubs.step(120);
	stubs.key(38, false);
	stubs.key(37, false);
	stubs.step(2);
	assert.ok(astronaut.grounded, "did not land");
	assert.strictEqual(feet(), 632, "landed at " + feet() + " x=" + astronaut.x);
});

test("tier 3 -> tier 4", function(){
	placeOn(3, 548);
	stubs.key(38, true);
	stubs.key(39, true);
	stubs.step(120);
	stubs.key(38, false);
	stubs.key(39, false);
	stubs.step(2);
	assert.ok(astronaut.grounded, "did not land");
	assert.strictEqual(feet(), 432, "landed at " + feet() + " x=" + astronaut.x);
});

test("tier 4 -> tier 5", function(){
	placeOn(4, 640);
	stubs.key(38, true);
	stubs.key(37, true);
	stubs.step(120);
	stubs.key(38, false);
	stubs.key(37, false);
	stubs.step(2);
	assert.ok(astronaut.grounded, "did not land");
	assert.strictEqual(feet(), 232, "landed at " + feet() + " x=" + astronaut.x);
});

test("walking off the edge starts a fall", function(){
	placeOn(2, 620);
	stubs.key(37, true);
	stubs.step(40);
	assert.strictEqual(astronaut.grounded, false);
	assert.ok(feet() > 832);
	stubs.step(240);
	stubs.key(37, false);
	stubs.step(2);
	assert.ok(astronaut.grounded, "never landed");
});

test("drop-through passes exactly one tier", function(){
	placeOn(3, 200);
	stubs.key(40, true);
	stubs.step(1);
	stubs.key(40, false);
	stubs.step(180);
	assert.ok(astronaut.grounded, "did not land after drop");
	assert.strictEqual(feet(), 1032, "landed at " + feet());
});

test("holding down after landing does not drill further", function(){
	placeOn(3, 200);
	stubs.key(40, true);
	stubs.step(200);
	assert.ok(astronaut.grounded, "should have landed and stayed");
	assert.strictEqual(feet(), 1032);
	stubs.key(40, false);
	stubs.step(1);
});

test("drop-through is refused on the solid ground", function(){
	placeOn(0, 400);
	stubs.key(40, true);
	stubs.step(10);
	assert.ok(astronaut.grounded);
	assert.strictEqual(feet(), 1232);
	stubs.key(40, false);
	stubs.step(1);
});

test("x clamps to the level bounds", function(){
	placeOn(0, 200);
	stubs.key(37, true);
	stubs.step(300);
	assert.strictEqual(astronaut.x, 0);
	stubs.key(37, false);
	stubs.step(1);

	stubs.key(39, true);
	stubs.step(600);
	assert.strictEqual(astronaut.x, 1600 - astronaut.width);
	stubs.key(39, false);
	stubs.step(1);
});

test("ceiling stops the jump on the top tier", function(){
	placeOn(5, 300);
	stubs.key(38, true);

	var minY = astronaut.y;
	for (var i = 0; i < 60; i++){
		stubs.step(1);
		minY = Math.min(minY, astronaut.y);
	}
	stubs.key(38, false);
	assert.strictEqual(minY, scene.ceilingY);
});

test("camera clamps on both axes", function(){
	placeOn(0, 200);
	scene.camera.snap();
	assert.strictEqual(Math.round(scene.camera.y), 640);
	assert.strictEqual(Math.round(scene.camera.x), 0);

	stubs.key(39, true);
	stubs.step(600);
	stubs.key(39, false);
	stubs.step(120);
	assert.strictEqual(Math.round(scene.camera.x), 576);

	placeOn(5, 300);
	scene.camera.snap();
	assert.strictEqual(Math.round(scene.camera.y), 0);

	placeOn(0, 0);
	scene.camera.snap();
	stubs.step(1);
	assert.strictEqual(Math.round(scene.camera.x), 0);
});

test("background source rect never leaves the image", function(){
	var corners = [
		[0, 0], [576, 0], [0, 640], [576, 640], [-50, 5000], [9999, -9999]
	];

	for (var i = 0; i < corners.length; i++){
		scene.camera.x = corners[i][0];
		scene.camera.y = corners[i][1];
		stubs.resetDrawCalls();
		scene.render();

		var call = stubs.drawCalls[0];
		var sourceX = call[0];
		var sourceY = call[1];
		var sourceWidth = call[2];
		var sourceHeight = call[3];

		assert.ok(sourceX >= 0 && sourceY >= 0, "negative source origin " + sourceX + "," + sourceY);
		assert.ok(sourceX + sourceWidth <= 1600, "right edge " + (sourceX + sourceWidth));
		assert.ok(sourceY + sourceHeight <= 1280, "bottom edge " + (sourceY + sourceHeight));
	}
});

test("scene coordinates line up with the background viewport", function(){
	placeOn(2, 700);
	stubs.resetDrawCalls();
	scene.render();

	var call = stubs.drawCalls[0];
	assert.strictEqual(call[0], scene.camera.originX());
	assert.strictEqual(call[1], scene.camera.originY());
});

test("walk cycle uses only walk frames", function(){
	placeOn(0, 200);

	var seen = {};
	stubs.key(39, true);
	for (var i = 0; i < 600; i++){
		stubs.step(1);
		seen[astronaut.frameIndex] = true;
	}
	stubs.key(39, false);
	stubs.step(1);

	var keys = Object.keys(seen).map(Number);
	var walk = astronaut.frames.walk;
	for (var k = 0; k < keys.length; k++){
		assert.ok(walk.indexOf(keys[k]) !== -1, "frame " + keys[k] + " is not a walk frame (" + keys.join(",") + ")");
	}
	assert.ok(seen[walk[0]] && seen[walk[1]] && seen[walk[2]], "walk cycle did not run: " + keys.join(","));
});

test("idle frame when standing still", function(){
	placeOn(0, 200);
	stubs.step(5);
	assert.strictEqual(astronaut.frameIndex, astronaut.frames.idle);
});

test("jump up and jump down use different frames", function(){
	placeOn(0, 300);
	stubs.key(38, true);
	stubs.step(6);
	assert.ok(astronaut.vy < 0, "not rising");
	assert.strictEqual(astronaut.frameIndex, astronaut.frames.jumpUp);

	for (var i = 0; i < 120 && astronaut.vy <= 0; i++){
		stubs.step(1);
	}
	assert.ok(astronaut.vy > 0, "never started falling");
	assert.strictEqual(astronaut.frameIndex, astronaut.frames.jumpDown, "falling pose expected");

	stubs.key(38, false);
	stubs.step(120);
});

test("shoot frame is shown while firing on the ground", function(){
	placeOn(1, 300);
	astronaut.shootCooldown = 0;
	stubs.key(17, true);
	stubs.step(3);
	assert.strictEqual(astronaut.frameIndex, astronaut.frames.shoot);

	stubs.key(17, false);
	for (var i = 0; i < 60 && astronaut.shootTimer > 0; i++){
		stubs.step(1);
	}
	assert.strictEqual(astronaut.frameIndex, astronaut.frames.idle);
	stubs.step(400);
});

test("airborne frame is used while falling off an edge", function(){
	placeOn(2, 620);
	stubs.key(37, true);
	for (var i = 0; i < 60 && astronaut.grounded; i++){
		stubs.step(1);
	}
	assert.strictEqual(astronaut.grounded, false, "never left the tier");
	assert.strictEqual(astronaut.frameIndex, astronaut.frames.jumpDown);
	stubs.key(37, false);
	stubs.step(240);
});

test("landing while walking shows a walk frame, never an air frame", function(){
	placeOn(2, 700);
	stubs.key(37, true);
	for (var i = 0; i < 90 && astronaut.grounded; i++){
		stubs.step(1);
	}
	assert.strictEqual(astronaut.grounded, false);
	assert.strictEqual(astronaut.frameIndex, astronaut.frames.jumpDown);

	for (i = 0; i < 120 && !astronaut.grounded; i++){
		stubs.step(1);
	}

	assert.ok(astronaut.grounded, "never landed");
	assert.ok(astronaut.frames.walk.indexOf(astronaut.frameIndex) !== -1, "non-walk frame on the ground: " + astronaut.frameIndex);
	stubs.key(37, false);
	stubs.step(2);
});

test("projectiles spawn on the hand line, in air too", function(){
	placeOn(1, 300);
	astronaut.shootCooldown = 0;
	stubs.key(17, true);
	stubs.step(1);
	assert.ok(bolts().length >= 1, "no bolt spawned");

	var bolt = bolts()[bolts().length - 1];
	assert.ok(Math.abs(bolt.y - (astronaut.y + 62 - 16)) < 0.001, "bolt y " + bolt.y);

	stubs.step(120);
	stubs.key(17, false);
	stubs.step(1);

	placeOn(1, 300);
	astronaut.shootCooldown = 0;
	stubs.key(38, true);
	stubs.step(12);
	assert.strictEqual(astronaut.grounded, false);

	var before = bolts().length;
	astronaut.shootCooldown = 0;
	stubs.key(17, true);
	stubs.step(1);
	assert.ok(bolts().length > before, "no bolt while airborne");

	bolt = bolts()[bolts().length - 1];
	assert.ok(Math.abs(bolt.y - (astronaut.y + 62 - 16)) < 0.001, "airborne bolt y " + bolt.y);

	stubs.key(38, false);
	stubs.key(17, false);
	stubs.step(400);
	assert.strictEqual(bolts().length, 0, "bolts never expired");
});

test("bolt travels in the facing direction and expires", function(){
	placeOn(1, 700);
	astronaut.facing = -1;
	astronaut.shootCooldown = 0;
	astronaut.shoot();

	var bolt = bolts()[bolts().length - 1];
	var startX = bolt.x;

	stubs.step(5);
	assert.ok(bolt.x < startX, "facing left but bolt moved right");

	stubs.step(400);
	assert.ok(bolts().indexOf(bolt) === -1, "bolt did not expire");
	assert.ok(scene.entities.indexOf(bolt) === -1, "dead bolt still in the scene");
});

test("bolt y follows the astronaut, not the ground", function(){
	placeOn(5, 300);
	astronaut.shootCooldown = 0;
	astronaut.shoot();

	var bolt = bolts()[bolts().length - 1];
	assert.strictEqual(bolt.y, 232 - 128 + 62 - 16);
	releaseAll();
});

console.log("\n" + results.passed + " passed, " + results.failed + " failed");
if (results.failed > 0){
	process.exit(1);
}
