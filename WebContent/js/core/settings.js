// Global namespace + tunables. Every other file hangs off `App`, so adding a
// new scene, entity or level never means touching the HTML beyond one script tag.
var App = window.App || {};
window.App = App;

App.settings = {
	canvas: {
		width: 1024,
		height: 640
	},

	loop: {
		step: 1 / 60,			// fixed physics step, keeps jumps FPS-independent
		maxSteps: 5,			// spiral-of-death guard after a long stall
		maxFrameDelta: 0.25
	},

	physics: {
		gravity: 1800,
		terminalFallSpeed: 1150
	},

	camera: {
		followRate: 7,
		verticalAnchor: 0.62	// 0 = player at the top of the view, 1 = at the bottom
	},

	assets: {
		tower: "image/tower.png",
		astronaut: "image/astronaut.png",
		blaster: "image/blaster.png"
	},

	player: {
		width: 128,
		height: 128,
		z: 10,
		walkSpeed: 240,
		frameDuration: 0.12,
		shootFrameDuration: 0.18,
		// Sprite sheet layout: idle, walk x3, shoot, jump up, jump down.
		frames: {
			idle: 0,
			walk: [1, 2, 3],
			shoot: 4,
			jumpUp: 5,
			jumpDown: 6
		},
		jumpSpeed: 960,			// apex = jumpSpeed^2 / (2 * gravity) ~ 256 px
		jumpCutSpeed: 480,		// releasing the key early shortens the jump
		coyoteTime: 0.10,
		jumpBuffer: 0.12,
		shootInterval: 0.25,
		dropNudge: 2,
		dropSpeed: 60,
		edgeInset: 12			// px of the hitbox that must overlap a slab
	},

	projectile: {
		width: 32,
		height: 32,
		speed: 760,
		z: 20
	},

	// Single source of truth for bindings AND for the on-screen hint.
	controls: {
		left:  { codes: [37, 65], hint: "&larr; &rarr; или A D", action: "движение" },
		right: { codes: [39, 68], hud: false },
		jump:  { codes: [38, 32], hint: "&uarr; или Пробел", action: "прыжок" },
		down:  { codes: [40, 83], hint: "&darr; или S", action: "спрыгнуть этажом ниже" },
		fire:  { codes: [17], hint: "Ctrl", action: "огонь из бластера" }
	},

	hud: ["left", "jump", "down", "fire"]
};
