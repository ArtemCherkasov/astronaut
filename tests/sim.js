// Headless physics/camera harness: drives the real game loop with fixed
// 1/60 s steps and asserts the jump, the one-way platforms, the drop-through
// and the camera clamps. Run with: node tests/sim.js

var fs = require("fs");
var path = require("path");
var vm = require("vm");
var assert = require("assert");

var stubs = require("./stubs");

var ROOT = path.join(__dirname, "..");
var FILES = [
	"js/level_1/level_1.js",
	"js/weapon/blaster.js",
	"js/astronaut/astronaut.js",
	"js/main.js"
];

for (var f = 0; f < FILES.length; f++){
	vm.runInThisContext(fs.readFileSync(path.join(ROOT, "WebContent", FILES[f]), "utf8"), {
		filename: FILES[f]
	});
}

var images = {
	"image/tower.png": { width: 1600, height: 1280 },
	"image/astronaut.png": { width: 896, height: 128 },
	"image/blaster.png": { width: 32, height: 32 }
};

startGame(images);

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
	return astronaut.y + astronaut.height;
}

function placeOn(tierIndex, x){
	var platform = level1.platforms[tierIndex];
	astronaut.x = (x === undefined) ? platform.x + 20 : x;
	astronaut.y = platform.y - astronaut.height;
	astronaut.vy = 0;
	astronaut.grounded = true;
	astronaut.platform = platform;
	astronaut.coyoteTime = 0;
	astronaut.jumpBuffer = 0;
	level1.snapCamera();
}

function releaseAll(){
	[37, 38, 39, 40, 65, 68, 83, 87, 32].forEach(function(code){
		stubs.key(code, false);
	});
	stubs.step(1);
}

test("boot: canvas is the viewport, level is the tower", function(){
	assert.strictEqual(stubs.canvas.width, 1024);
	assert.strictEqual(stubs.canvas.height, 640);
	assert.strictEqual(level1.width, 1600);
	assert.strictEqual(level1.height, 1280);
	assert.strictEqual(astronaut.y, 1232 - 128);
});

test("geometry: 200 px between tiers, gaps stay jumpable", function(){
	var tiers = level1.platforms.slice(0, 6);
	for (var i = 1; i < tiers.length; i++){
		assert.strictEqual(tiers[i - 1].y - tiers[i].y, 200);
	}
	assert.strictEqual(level1.platforms[0].y, 1232);
	assert.strictEqual(level1.platforms[0].oneWay, false);
	for (i = 1; i < tiers.length; i++){
		assert.strictEqual(tiers[i].oneWay, true);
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
	assert.strictEqual(astronaut.x, 1600 - 128);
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
	assert.strictEqual(minY, level1.ceilingY);
});

test("camera clamps on both axes", function(){
	placeOn(0, 200);
	level1.snapCamera();
	assert.strictEqual(Math.round(level1.camera.y), 640);
	assert.strictEqual(Math.round(level1.camera.x), 0);

	stubs.key(39, true);
	stubs.step(600);
	stubs.key(39, false);
	stubs.step(120);
	assert.strictEqual(Math.round(level1.camera.x), 576);

	placeOn(5, 300);
	level1.snapCamera();
	assert.strictEqual(Math.round(level1.camera.y), 0);

	placeOn(0, 0);
	level1.snapCamera();
	stubs.step(1);
	assert.strictEqual(Math.round(level1.camera.x), 0);
});

test("background source rect never leaves the image", function(){
	var corners = [
		[0, 0], [576, 0], [0, 640], [576, 640], [-50, 5000], [9999, -9999]
	];

	for (var i = 0; i < corners.length; i++){
		level1.camera.x = corners[i][0];
		level1.camera.y = corners[i][1];
		stubs.resetDrawCalls();
		level1.render();

		var call = stubs.drawCalls[0];
		var sx = call[0];
		var sy = call[1];
		var sw = call[2];
		var sh = call[3];
		assert.ok(sx >= 0 && sy >= 0, "negative source origin " + sx + "," + sy);
		assert.ok(sx + sw <= 1600, "right edge " + (sx + sw));
		assert.ok(sy + sh <= 1280, "bottom edge " + (sy + sh));
	}
});

test("walk cycle never shows the airborne frame", function(){
	placeOn(0, 200);
	var seen = {};
	stubs.key(39, true);
	for (var i = 0; i < 600; i++){
		stubs.step(1);
		seen[astronaut.frameIndex] = true;
	}
	stubs.key(39, false);
	stubs.step(1);

	assert.ok(!seen[astronaut.airFrameIndex], "air frame leaked into the walk cycle: " + Object.keys(seen).join(","));
	assert.ok(seen[0] !== undefined && seen[1] !== undefined && seen[3] !== undefined);
});

test("airborne frame is used while falling", function(){
	placeOn(2, 620);
	stubs.key(37, true);
	stubs.step(25);
	assert.strictEqual(astronaut.grounded, false);
	assert.strictEqual(astronaut.frameIndex, astronaut.airFrameIndex);
	stubs.key(37, false);
	stubs.step(240);
});

test("projectiles spawn on the hand line, in air too", function(){
	placeOn(1, 300);
	stubs.key(32, true);
	stubs.step(1);
	assert.ok(level1.projectiles.length >= 1, "no bolt spawned");
	var bolt = level1.projectiles[level1.projectiles.length - 1];
	assert.ok(Math.abs(bolt.y - (astronaut.y + 62 - 16)) < 0.001, "bolt y " + bolt.y + " vs " + (astronaut.y + 62 - 16));

	stubs.step(120);
	stubs.key(32, false);
	stubs.step(1);

	placeOn(1, 300);
	stubs.key(38, true);
	stubs.step(12);
	assert.strictEqual(astronaut.grounded, false);
	var beforeX = level1.projectiles.length;
	stubs.key(32, true);
	stubs.step(1);
	assert.ok(level1.projectiles.length > beforeX, "no bolt while airborne");
	bolt = level1.projectiles[level1.projectiles.length - 1];
	assert.ok(Math.abs(bolt.y - (astronaut.y + 62 - 16)) < 0.001, "airborne bolt y " + bolt.y);

	stubs.key(38, false);
	stubs.key(32, false);
	stubs.step(400);
	assert.strictEqual(level1.projectiles.length, 0, "bolts never expired");
});

test("bolt travels in the facing direction and inside the level", function(){
	placeOn(1, 700);
	astronaut.facing = -1;
	astronaut.shootCooldown = 0;
	astronaut.shoot();
	var bolt = level1.projectiles[level1.projectiles.length - 1];
	var startX = bolt.x;
	stubs.step(5);
	assert.ok(bolt.x < startX, "facing left but bolt moved right");
	stubs.step(400);
	assert.ok(level1.projectiles.indexOf(bolt) === -1, "bolt did not expire");
});

test("bolt y follows the astronaut, not the ground", function(){
	placeOn(5, 300);
	astronaut.shootCooldown = 0;
	astronaut.shoot();
	var bolt = level1.projectiles[level1.projectiles.length - 1];
	assert.strictEqual(bolt.y, 232 - 128 + 62 - 16);
	releaseAll();
});

console.log("\n" + results.passed + " passed, " + results.failed + " failed");
if (results.failed > 0){
	process.exit(1);
}
