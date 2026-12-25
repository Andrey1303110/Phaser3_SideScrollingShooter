import { startupLanguage, startupText } from '../startupLanguage';
import { RENDER_SCALE, restartStandard } from '../viewport';
import { getFontName } from '../Utils';

export class AssetLoadReport {
    constructor(scene) {
        this.scene = scene;
        this.failedPaths = new Set();
        this.expectedFiles = [];
        const event = Phaser.Loader.Events.FILE_LOAD_ERROR;
        const onError = file => {
            if (RENDER_SCALE > 1 && file.url?.includes?.('/assets/hd/')) restartStandard();
            return this.failedPaths.add(file.url || file.src || String(file.key));
        };
        scene.load.on(event, onError);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            scene.load.off(event, onError);
            this.dialog?.remove();
        });
    }

    expect(path, isReady) {
        this.expectedFiles.push({ path, isReady });
    }

    show({ retry, proceed, isOptional = () => false }) {
        // A network request can succeed even if Phaser cannot decode the file.
        const paths = new Set(this.failedPaths);
        for (const { path, isReady } of this.expectedFiles) {
            if (!isReady()) {
                paths.add(path);
            }
        }
        if (!paths.size) {
            return false;
        }

        const language = startupLanguage();
        const words = startupText('AssetLoad');
        const canContinue = proceed && [...paths].every(isOptional);
        const template = document.getElementById('asset-load-report');
        const dialog = this.dialog = template.content.firstElementChild.cloneNode(true);
        dialog.style.fontFamily = getFontName(language) + ', sans-serif';
        dialog.querySelector('h2').textContent = words.title;
        dialog.querySelector('p').textContent = canContinue ? words.optional : words.required;
        const list = dialog.querySelector('ul');
        for (const path of paths) {
            const file = document.createElement('li');
            file.textContent = path;
            list.append(file);
        }
        const [retryButton, continueButton] = dialog.querySelectorAll('button');
        this._bindButton(retryButton, words.retry, retry);
        if (canContinue) {
            this._bindButton(continueButton, words.proceed, proceed);
        }
        else {
            continueButton.remove();
        }
        document.body.append(dialog);
        retryButton.focus();
        return true;
    }

    _bindButton(button, text, action) {
        button.textContent = text;
        button.addEventListener('click', () => {
            this.dialog.remove();
            action();
        }, { once: true });
    }
}
