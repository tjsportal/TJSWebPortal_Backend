
const executeQuery = (query, db) => {
    return new Promise((resolve, reject) => {
        console.log("Promise");
        // console.log(db);
        db.query(query).then(result => {
            // console.log(result);
            resolve(result);
        }).catch(error => {
            console.log("Error", error);
            reject(error);
        });
    });
}

module.exports = {
    executeQuery
}
