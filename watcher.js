const fs = require('fs');
const crypto = require('crypto');
const chokidar = require('chokidar');
const Web3 = require('web3');
const TruffleContract = require('@truffle/contract');
const path = require('path');

// Load Fossilizer contract artifact
const fossilizerArtifact = require('./build/contracts/Fossilizer.json');
const Fossilizer = TruffleContract(fossilizerArtifact);

// Connect to local Truffle Develop blockchain
const web3 = new Web3('http://127.0.0.1:9545');
Fossilizer.setProvider(web3.currentProvider);

async function fossilize(filePath, hash) {
    const accounts = await web3.eth.getAccounts();
    const fossilizerInstance = await Fossilizer.deployed();

    console.log('New file:', filePath);
    console.log('SHA256 hash:', hash);

    // Convert hash to BigNumber string if needed (or just send as string)
    await fossilizerInstance.fossilizeDocument(hash, path.basename(filePath), "localhost", { from: accounts[0] });
    console.log('Document fossilized on blockchain!');
}

async function startWatcher() {
    const fossilizerInstance = await Fossilizer.deployed();
    console.log('Fossilizer contract ready at:', fossilizerInstance.address);

    chokidar.watch('./root', { ignoreInitial: true }).on('all', (event, filePath) => {
        if (event !== 'add') return;

        fs.readFile(filePath, (err, data) => {
            if (err) {
                console.error('Error reading file:', err);
                return;
            }

            const hash = crypto.createHash('sha256').update(data).digest('hex');
            fossilize(filePath, hash);
        });
    });

    console.log('Watching ./root for new files...');
}

// Run the watcher
startWatcher().catch(err => console.error(err));
