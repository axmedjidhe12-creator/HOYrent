const fs = require('fs');
const path = require('path');

const seedAllModules = async () => {
    try {
        const seedFiles = fs.readdirSync(__dirname).filter((file) => file !== 'index.js');

        for (const file of seedFiles) {
            const seedFunction = require(path.join(__dirname, file));
            if (typeof seedFunction === 'function') {
                await seedFunction();
            }
        }

        console.log('All modules seeding completed.');
    } catch (error) {
        console.error('Error seeding all modules:', error);
        throw error;
    }
};

module.exports = seedAllModules;
