var canvas;
var level1;
var astronaut;
var input;

var GameInput = function(){
	var keys = {};
	var pressed = {};
	var bindings = {
		37: "left",
		65: "left",
		39: "right",
		68: "right",
		38: "jump",
		32: "jump",
		40: "down",
		83: "down",
		17: "fire"
	};

	var that = {};

	that.isDown = function(action){
		return keys[action] === true;
	};

	that.wasPressed = function(action){
		return pressed[action] === true;
	};

	that.endFrame = function(){
		pressed = {};
	};

	that.clear = function(){
		keys = {};
		pressed = {};
	};

	window.addEventListener("keydown", function(event){
		var action = bindings[event.keyCode];
		if (action){
			if (!keys[action]){
				pressed[action] = true;		// auto-repeat must not re-trigger a jump
			}
			keys[action] = true;
			event.preventDefault();
		}
	}, false);

	window.addEventListener("keyup", function(event){
		var action = bindings[event.keyCode];
		if (action){
			keys[action] = false;
		}
	}, false);

	window.addEventListener("blur", that.clear, false);

	return that;
};

function preload(sources, callback){
	var images = {};
	var remaining = sources.length;

	if (remaining === 0){
		callback(images);
		return images;
	}

	for (var i = 0; i < sources.length; i++){
		var image = new Image();
		image.onload = function(){
			remaining -= 1;
			if (remaining === 0){
				callback(images);
			}
		};
		image.src = sources[i];
		images[sources[i]] = image;
	}

	return images;
}

$(document).ready(function(){
	canvas = document.getElementById("astronautAnimation");
	canvas.width = 1024;
	canvas.height = 640;

	var images = preload([
		"image/tower.png",
		"image/astronaut.png",
		"image/blaster.png"
	], function(){
		startGame(images);
	});
});

function startGame(images){
	level1 = new Level_1(canvas, images["image/tower.png"], images["image/blaster.png"]);

	astronaut = new Astronaut({
		level: level1,
		image: images["image/astronaut.png"]
	});

	level1.addSceneObjects(astronaut);
	level1.snapCamera();
	input = GameInput();

	var lastTime = null;

	function gameLoop(timestamp){
		if (lastTime === null){
			lastTime = timestamp;
		}

		var dt = Math.min((timestamp - lastTime) / 1000, 0.05);
		lastTime = timestamp;

		level1.update(dt, input);
		level1.render();

		requestAnimationFrame(gameLoop);
	}

	requestAnimationFrame(gameLoop);
}
