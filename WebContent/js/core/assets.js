// Image loader with a stable, error-tolerant completion callback: a missing
// file logs a warning and still lets the game boot instead of hanging forever.
App.Assets = {
	load: function(manifest, onComplete, onProgress){
		var images = {};
		var settled = {};
		var names = [];
		var loaded = 0;
		var total;
		var name, i;

		for (name in manifest){
			if (manifest.hasOwnProperty(name)){
				names.push(name);
			}
		}

		total = names.length;

		if (total === 0){
			onComplete(images);
			return images;
		}

		function finish(key, image, failed){
			if (settled[key]){
				return;
			}
			settled[key] = true;
			image.failed = failed;
			loaded += 1;

			if (onProgress){
				onProgress(key, image, loaded, total);
			}
			if (loaded === total){
				onComplete(images);
			}
		}

		function startLoad(key){
			var image = new Image();

			image.onload = function(){
				finish(key, image, false);
			};
			image.onerror = function(){
				if (window.console && window.console.warn){
					window.console.warn("asset failed to load: " + manifest[key]);
				}
				finish(key, image, true);
			};

			image.src = manifest[key];
			images[key] = image;

			// Some browsers fire no load event for a cached image.
			if (image.complete && image.naturalWidth){
				finish(key, image, false);
			}
		}

		for (i = 0; i < names.length; i++){
			startLoad(names[i]);
		}

		return images;
	}
};
