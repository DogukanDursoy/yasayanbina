const { execFile } = require('child_process');
const { promisify } = require('util');
const path = require('path');

// Promisify execFile to use with async/await
const execFileAsync = promisify(execFile);

/**
 * Runs tahmin.py with 8 parameters and returns the output
 * @param {*} param1 hava sicakligi
 * @param {*} param2 hava_sicakligi
 * @param {*} param3 toprak_tipi
 * @param {*} param4 rüzgar_hizi
 * @param {*} param5 nem_orani
 * @param {*} param6 arazi_alan_m2
 * @param {*} param7 bitki_sayisi
 * @param {*} param8 sulama_sekli
 * @returns {Promise<string>} su_miktari
 */
async function runTahminPy(param1, param2, param3, param4, param5, param6, param7, param8) {
    try {
        // Convert parameters to strings
        const params = [param1, param2, param3, param4, param5, param6, param7, param8].map(String);
        
        // Get the script path - adjust as needed
        const scriptPath = path.resolve(process.cwd(), 'tahmin.py');
        
        // Execute Python script with parameters
        const { stdout } = await execFileAsync('python', [scriptPath, ...params]);
        
        return stdout.trim();
    } catch (error) {
        console.error('Error executing tahmin.py:', error);
        throw error;
    }
}

module.exports = runTahminPy;