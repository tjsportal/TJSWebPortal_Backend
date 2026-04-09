const {getDbObject} = require("../../helper/dbConnector");
const jwt = require("jsonwebtoken");
const config = require("../config");
const {readInventory1, readInventory2, readInventory3, Frm_Main} = require("../helper/Constants");
const moment = require("moment");

const getSalesReport = async (req, res) => {

    const base64String = req.header('Information');
    console.log(base64String, "String from header");
    // console.log(token)
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');

    const dbConfig = JSON.parse(decodedString);
    // return res.json(
    //         JSON.parse(decodedString)
    // )
    // console.log(decodedString)
    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password)
    const query = ``;

    const result = await db.query(query);
    res.json({...result});

};
const loadExpense = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    const dbConfig = JSON.parse(decodedString);

    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    try {
        const [expenses, categories, warehouses] = await Promise.all([
            executeQuery(`SELECT expense FROM Setup_expense`, db),
            executeQuery(`SELECT DISTINCT Category FROM Setup_expense`, db),
            executeQuery(`SELECT Warehouse FROM Setup_warehouses WHERE Delete_Flag = '0' ORDER BY Warehouse ASC`, db),
        ]);
        const data = {
            expenses: expenses[0].map(_expense => _expense.expense),
            categories: categories[0].map(_category => _category.Category),
            warehouses: warehouses[0].map(_warehouse => _warehouse.Warehouse),
        };

        console.log(data, "Data");

        res.json(data);
    } catch (err) {
        console.error('Error executing SQL queries: ' + err);
        res.status(500).json({error: 'An error occurred'});
    }

};
const getExpenseReport = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    const dbConfig = JSON.parse(decodedString);

    // Parse the fromDate and toDate parameters from the request body
    const {fromDate, toDate, warehouse, category, expense_type} = req.body;
    console.log(warehouse);
    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    let query = `
        SELECT E_ID as [EXPENSE#],
            Value_Date,
            Amount_USD,
            Amount_LBP,
            Rate,
            Total,
            Expense_Type,
            E.Remarks,
            S.Name,
            E.Modified_By,
            E.Warehouse
        FROM
            Expenses E
        INNER JOIN
            Other_Accounts S ON E.S_ID = S.ID
        INNER JOIN
            setup_Expense ST ON ST.Expense = E.Expense_Type
        WHERE
            Value_Date BETWEEN '${fromDate}' AND '${toDate}'
            AND e.delete_flag = '0'
    `;
    if (warehouse)
        query += `AND E.Warehouse = '${warehouse}'`;
    if (category)
        query += `AND St.category = '${category}'`;
    if (expense_type)
        query += `AND expense_type = '${expense_type}'`
    console.log(query);
    const result = await db.query(query);
    const resultsArray = result[0].map((item) => {
        // console.log(item, 'item');
        if (item && item.hasOwnProperty('Value_Date') && item.Value_Date) {
            item.Value_Date = moment.utc(item.Value_Date).format('DD-MMM-yyyy, HH:mm:ss');
        }
        return item;
    });
    console.log(resultsArray, 'results');
    res.json({resultsArray});
};
const loadFilters = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    console.log(decodedString);
    const dbConfig = JSON.parse(decodedString);

    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    try {
        const [categories, suppliers, collections, warehouses, exchangeRates] = await Promise.all([
            executeQuery(`SELECT ID, Category FROM Setup_Category WHERE delete_flag = '0' ORDER BY Category ASC`, db),
            executeQuery(`SELECT ID, Name FROM Suppliers WHERE delete_flag = '0' ORDER BY Name ASC`, db),
            executeQuery(`SELECT Collection FROM Setup_Collection ORDER BY Collection ASC`, db),
            executeQuery(`SELECT Warehouse FROM Setup_warehouses WHERE Delete_Flag = '0' ORDER BY Warehouse ASC`, db),
            executeQuery(`SELECT TOP 1 * FROM Exchange_Rates ORDER BY ID DESC`, db),
        ]);
        const data = {
            categories: categories[0],
            suppliers: suppliers[0],
            collections: collections[0].map(_collection => _collection.Collection),
            warehouses: warehouses[0].map(_warehouse => _warehouse.Warehouse),
            exchangeRates: exchangeRates[0][0]
        };
        console.log(categories);
        res.json(data);
    } catch (err) {
        console.error('Error executing SQL queries: ' + err);
        res.status(500).json({error: 'An error occurred'});
    }
}
const getExchangeRate = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    console.log(decodedString);
    const dbConfig = JSON.parse(decodedString);

    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    try {
        const [exchangeRates] = await Promise.all([
            executeQuery(`SELECT TOP 1 * FROM Exchange_Rates ORDER BY ID DESC`, db),
        ]);
        res.json({exchangeRates: exchangeRates[0][0]});
    } catch (err) {
        console.error('Error executing SQL queries: ' + err);
        res.status(500).json({error: 'An error occurred'});
    }
}
const getInventoryReport = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    const dbConfig = JSON.parse(decodedString);

    // Parse the fromDate and toDate parameters from the request body
    const {
        warehouse, Collection,
        External_Ref_Number, Barcode,
        Inventory_Type, exludeOthers,
        Model, allDates, fromDate, toDate,
        CT_ID, S_ID, quantity, quantityLessThan,
        Description, currency, systemConfiguration, exchangeRates
    } = req.body;
    console.log(systemConfiguration);
    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    let query = readInventory1;
    if (warehouse)
        query += `AND warehouse='${warehouse}'`;
    if (Collection)
        query += `AND Collection='${Collection}'`;
    if (External_Ref_Number)
        query += `AND External_Ref_Number='${External_Ref_Number}'`;
    if (Barcode)
        query += `AND Barcode='${Barcode}'`;
    if (Inventory_Type && Inventory_Type !== "all") {
        console.log("inisde if gold or diamond");
        if (Inventory_Type === "diamond")
            query += `AND Inventory_Type IN ('Gold PO','Diamond PO','Production')`;
        if (Inventory_Type === "gold")
            query += `AND Inventory_Type IN ('Purchase Order')`;
    }
    if (exludeOthers)
        query += `AND G_Stock_Type <> 'Other'`;
    if (Model)
        query += `AND Model LIKE '%${Model}%'`;
    if (allDates === false) {
        console.log("ALL dates log", allDates);
        if (fromDate && toDate)
            query += `AND entry_date BETWEEN '${fromDate}' AND '${toDate}'`
    }
    if (CT_ID)
        query += `AND CT_ID='${CT_ID}'`;
    if (S_ID)
        query += `AND S_ID='${S_ID}'`;
    if (quantity === "greaterThanZero")
        query += `AND QTY > 0`;
    else if (quantity === "lessThanNumber")
        query += `AND QTY <= '${quantityLessThan}'`;
    if (Description)
        query += `AND Description like '%${Description}%'`;
    if (currency && currency !== "all") {
        if (currency === "secondary")
            query += `AND Secondary_Currency_Flag='1'`;
        if (currency === "primary")
            query += `AND Secondary_Currency_Flag='0'`;
    }

    query += `UNION ALL `;

    query += readInventory2;

    if (warehouse)
        query += `AND warehouse='${warehouse}'`;
    if (Collection)
        query += `AND Collection='${Collection}'`;
    if (External_Ref_Number)
        query += `AND External_Ref_Number='${External_Ref_Number}'`;
    if (Barcode)
        query += `AND Barcode='${Barcode}'`;
    if (Inventory_Type && Inventory_Type !== "all") {
        console.log("inisde if gold or diamond");
        if (Inventory_Type === "diamond")
            query += `AND Inventory_Type IN ('Gold PO','Diamond PO','Production')`;
        if (Inventory_Type === "gold")
            query += `AND Inventory_Type IN ('Purchase Order')`;
    }
    if (exludeOthers)
        query += `AND G_Stock_Type <> 'Other'`;
    if (Model)
        query += `AND Model LIKE '%${Model}%'`;
    if (allDates === false) {
        console.log("ALL dates log", allDates);
        if (fromDate && toDate)
            query += `AND entry_date BETWEEN '${fromDate}' AND '${toDate}'`
    }
    if (CT_ID)
        query += `AND CT_ID='${CT_ID}'`;
    if (S_ID)
        query += `AND S_ID='${S_ID}'`;
    if (quantity === "greaterThanZero")
        query += `AND QTY > 0`;
    else if (quantity === "lessThanNumber")
        query += `AND QTY <= '${quantityLessThan}'`;
    if (Description)
        query += `AND Description like '%${Description}%'`;
    if (currency && currency !== "all") {
        if (currency === "secondary")
            query += `AND Secondary_Currency_Flag='1'`;
        if (currency === "primary")
            query += `AND Secondary_Currency_Flag='0'`;
    }

    // query += `UNION ALL `;
    query += `Union All Select  Entry_Date,Barcode, Category, Description,Inventory_Type,
    G_Item_Type,Qty,G_Stock_Type,G_Weight_Gold,G_Loss,G_Stock_Type2,G_Weight_Gold2,G_Loss2,'','','',
        Gold_Ounce,Silver_Ounce,Fixed_Selling_Price,
        (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '8K' then 
        G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 when '16K' 
        then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 when '9K' 
        then G_Weight_Gold*qty*${Frm_Main.Stock_Type_9K_Value}/750 when '14K' then 
        G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value}/750  when '21K' 
        then G_Weight_Gold*qty*${Frm_Main.Stock_Type_21K_Value}/750 when '22K' 
        then G_Weight_Gold*qty*${Frm_Main.Stock_Type_22K_Value}/750 when '24K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value}/750 Else 0 END ),
        (case G_Stock_Type when  'Silver' then G_Weight_Gold*qty Else 0 End),
        case Secondary_Currency_Flag  when  '1' Then`;
    if (systemConfiguration === "Multiply") {
        query += ` (G_Labor_Cost_Price* ${exchangeRates.LBP_Rate_Buy} *G_Weight_Gold*qty + G_Labor_Cost_Fixed* ${exchangeRates.LBP_Rate_Buy} *Qty) `;
    } else {
        query += ` (G_Labor_Cost_Price/${exchangeRates.LBP_Rate_Buy}*G_Weight_Gold*qty + G_Labor_Cost_Fixed/ ${exchangeRates.LBP_Rate_Buy}*Qty) `;
    }
    query += `ELSE (G_Labor_Cost_Price*G_Weight_Gold*qty + G_Labor_Cost_Fixed*Qty) END`;

    query += `,'0', case Secondary_Currency_Flag  when  '1' Then `

    if (systemConfiguration === "Multiply") {
        query += ` (G_Labor_Cost_Price* ${exchangeRates.LBP_Rate_Buy} *G_Weight_Gold*qty + 
        G_Labor_Cost_Fixed* ${exchangeRates.LBP_Rate_Buy} *Qty)+ (case G_Stock_Type when  
        '18k' then G_Weight_Gold*qty when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value}
        /750 when '8K' then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 
        when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 
        when '14K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value}/750  when '21K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value}/750 when '22K' then 
        G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 when '24K' then 
        G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value}/750 Else 0 END)* 
        (${exchangeRates.Gold_Buying_18K_Real} ) + (case G_Stock_Type when  'Silver' then 
        G_Weight_Gold*qty Else 0 End) * ( ${exchangeRates.Silver_925_Buying} ) `
    } else {
        query += ` (G_Labor_Cost_Price/${exchangeRates.LBP_Rate_Buy}*G_Weight_Gold*qty + 
        G_Labor_Cost_Fixed/${exchangeRates.LBP_Rate_Buy}*Qty)+ 
        (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '9K' then 
        G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value}/750 when '8K' 
        then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 
        when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 
        when '14K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value}/750  
        when '21K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value} /750 
        when '22K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 
        when '24K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value} /750 
        Else 0 END)* (${exchangeRates.Gold_Buying_18K_Real}) + 
        (case G_Stock_Type when  'Silver' then G_Weight_Gold*qty Else 0 End) * 
        ( ${exchangeRates.Silver_925_Buying}) `
    }
    query += ` Else (G_Labor_Cost_Price*G_Weight_Gold*qty + G_Labor_Cost_Fixed*Qty)+ 
    (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '9K' then 
    G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value}/750 when '8K' 
    then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 
    when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 
    when '14K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value}/750  
    when '21K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value}/750 
    when '22K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value}/750 
    when '24K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value}/750 
    Else 0 END)* (${exchangeRates.Gold_Buying_18K_Real}) + (case G_Stock_Type
     when  'Silver' then G_Weight_Gold*qty Else 0 End) * 
     (${exchangeRates.Silver_925_Buying} ) End`;
    query += `,G_Margin_Profit,case Secondary_Currency_Flag  when  '1' Then `;
    if (systemConfiguration === "Multiply") {
        query += ` ((G_Labor_Selling_Price* ${exchangeRates.LBP_Rate_Sell} *G_Weight_Gold*qty + 
        G_Labor_Selling_Fixed* ${exchangeRates.LBP_Rate_Sell} *Qty)+ 
        (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '8K' then G_Weight_Gold*qty*333/750 
        when '10K' then G_Weight_Gold*qty*417/750 when '16K' then G_Weight_Gold*qty*667/750 
        when '17K' then G_Weight_Gold*qty*708/750 when '9K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value} /750 
        when '14K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value} /750  
        when '21K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value}/750 
        when '22K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 
        when '24K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value} /750 
        Else 0 END)* ( ${exchangeRates.Gold_Selling_18K} ) + 
        (case G_Stock_Type when  'Silver' then G_Weight_Gold*qty Else 0 End) * 
        ( ${exchangeRates.Silver_925_Selling} ) )  + 
        (((G_Labor_Selling_Price*G_Weight_Gold*qty + G_Labor_Selling_Fixed*Qty)+ 
        (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '8K' 
        then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 
        when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 
        when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value} /750 when '14K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value} /750  when '21K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value} /750 when '22K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 when '24K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value} /750 Else 0 END)* 
        (${exchangeRates.Gold_Selling_18K} ) + (case G_Stock_Type when  'Silver' 
        then G_Weight_Gold*qty Else 0 End) * 
        ( ${exchangeRates.Silver_925_Selling} ) )*0.01*G_Margin_Profit) `
    } else {
        query += ` ((G_Labor_Selling_Price/ ${exchangeRates.LBP_Rate_Sell} *G_Weight_Gold*qty + 
        G_Labor_Selling_Fixed/${exchangeRates.LBP_Rate_Sell}*Qty)+ 
        (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '8K' 
        then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 
        when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 
        when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value} /750 when '14K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value} /750  when '21K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value} /750 when '22K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 when '24K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value} /750 Else 0 END)* 
        ( ${exchangeRates.Gold_Selling_18K} ) + (case G_Stock_Type when  'Silver' 
        then G_Weight_Gold*qty Else 0 End) * ( ${exchangeRates.Silver_925_Selling} ) )  + 
        (((G_Labor_Selling_Price*G_Weight_Gold*qty + G_Labor_Selling_Fixed*Qty)+ 
        (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '8K' 
        then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 
        when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 
        when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value} /750 when '14K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value} /750  when '21K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value} /750 when '22K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 when '24K' 
        then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value} /750 Else 0 END)* 
        ( ${exchangeRates.Gold_Selling_18K} ) + (case G_Stock_Type when  'Silver' 
        then G_Weight_Gold*qty Else 0 End) * 
        ( ${exchangeRates.Silver_925_Selling} ) )*0.01*G_Margin_Profit) `
    }
    query += ` Else((G_Labor_Selling_Price*G_Weight_Gold*qty + G_Labor_Selling_Fixed*Qty)+ 
    (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '8K' 
    then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 
    when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 
    when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value}/750 
    when '14K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value} /750  
    when '21K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value} /750 
    when '22K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 
    when '24K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value} /750 
    Else 0 END)* ( ${exchangeRates.Gold_Selling_18K} ) + 
    (case G_Stock_Type when  'Silver' then G_Weight_Gold*qty Else 0 End) * 
    (${exchangeRates.Silver_925_Selling} ) )  + 
    (((G_Labor_Selling_Price*G_Weight_Gold*qty + G_Labor_Selling_Fixed*Qty)+ 
    (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '8K' 
    then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 
    when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 
    when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value}/750 
    when '14K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value} /750  
    when '21K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value} /750 
    when '22K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 
    when '24K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value} /750 
    Else 0 END)* ( ${exchangeRates.Gold_Selling_18K} ) + (case G_Stock_Type 
    when  'Silver' then G_Weight_Gold*qty Else 0 End) * 
    (${exchangeRates.Silver_925_Selling} ) )*0.01*G_Margin_Profit)End `

    query += `,(case G_Stock_Type when  'Platinum' then G_Weight_Gold*qty Else 0 End),
    Collection,model, External_Ref_Number,warehouse 
     From Inventory I Where delete_flag='0'and Inventory_Type in 
     ('Purchase Order') and G_Item_Type = 'Piece' `;

    if (warehouse)
        query += `AND warehouse='${warehouse}'`;
    if (Collection)
        query += `AND Collection='${Collection}'`;
    if (External_Ref_Number)
        query += `AND External_Ref_Number='${External_Ref_Number}'`;
    if (Barcode)
        query += `AND Barcode='${Barcode}'`;
    if (Inventory_Type && Inventory_Type !== "all") {
        console.log("inisde if gold or diamond");
        if (Inventory_Type === "diamond")
            query += `AND Inventory_Type IN ('Gold PO','Diamond PO','Production')`;
        if (Inventory_Type === "gold")
            query += `AND Inventory_Type IN ('Purchase Order')`;
    }
    if (exludeOthers)
        query += `AND G_Stock_Type <> 'Other'`;
    if (Model)
        query += `AND Model LIKE '%${Model}%'`;
    if (allDates === false) {
        console.log("ALL dates log", allDates);
        if (fromDate && toDate)
            query += `AND entry_date BETWEEN '${fromDate}' AND '${toDate}'`
    }
    if (CT_ID)
        query += `AND CT_ID='${CT_ID}'`;
    if (S_ID)
        query += `AND S_ID='${S_ID}'`;
    if (quantity === "greaterThanZero")
        query += `AND QTY > 0`;
    else if (quantity === "lessThanNumber")
        query += `AND QTY <= '${quantityLessThan}'`;
    if (Description)
        query += `AND Description like '%${Description}%'`;
    if (currency && currency !== "all") {
        if (currency === "secondary")
            query += `AND Secondary_Currency_Flag='1'`;
        if (currency === "primary")
            query += `AND Secondary_Currency_Flag='0'`;
    }

    query += `
    Union All Select  Entry_Date, Barcode, Category, Description, Inventory_Type, 
    G_Item_Type, Qty, G_Stock_Type, G_Weight_Gold, G_Loss, G_Stock_Type2, G_Weight_Gold2, 
    G_Loss2,'','','',Gold_Ounce,Silver_Ounce,Fixed_Selling_Price, (case G_Stock_Type 
    when  '18k' then G_Weight_Gold when '9K' then G_Weight_Gold* ${Frm_Main.Stock_Type_9K_Value}/750 
    when '8K' then G_Weight_Gold*333/750 when '10K' then G_Weight_Gold*417/750 
    when '16K' then G_Weight_Gold*667/750 when '17K' then G_Weight_Gold*708/750 
    when '14K' then G_Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/750  
    when '21K' then G_Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/750 
    when '22K' then G_Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/750 
    when '24K' then G_Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/750 
    Else 0 END ),(case G_Stock_Type when  'Silver' then G_Weight_Gold Else 0 End),
    (G_Labor_Cost_Price*G_Weight_Gold + G_Labor_Cost_Fixed*Qty),'0',
    (G_Labor_Cost_Price*G_Weight_Gold + G_Labor_Cost_Fixed*Qty)+ 
    (case G_Stock_Type when  '18k' then G_Weight_Gold when '9K' 
    then G_Weight_Gold* ${Frm_Main.Stock_Type_9K_Value}/750 
    when '14K' then G_Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/750 
    when '8K' then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*417/750 
    when '16K' then G_Weight_Gold*667/750 when '17K' then G_Weight_Gold*708/750  
    when '21K' then G_Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/750 
    when '22K' then G_Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/750 
    when '24K' then G_Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/750 
    Else 0 END)* ( ${exchangeRates.Gold_Buying_18K_Real}) + 
    (case G_Stock_Type when  'Silver' then G_Weight_Gold Else 0 End) * 
    ( ${exchangeRates.Silver_925_Buying}), 
    G_Margin_Profit,
    ((G_Labor_Selling_Price*G_Weight_Gold + G_Labor_Selling_Fixed)+ 
    (case G_Stock_Type when  '18k' then G_Weight_Gold when '9K' 
    then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value}/750 when '14K' 
    then G_Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/750  when '21K' 
    then G_Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/750 when '22K' 
    then G_Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/750 when '8K' 
    then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 when '16K' 
    then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750  when '24K' 
    then G_Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/750 Else 0 END)* 
    ( ${exchangeRates.Gold_Selling_18K}) + (case G_Stock_Type when  'Silver' 
    then G_Weight_Gold Else 0 End) * ( ${exchangeRates.Silver_925_Selling}) )  + 
    (((G_Labor_Selling_Price*G_Weight_Gold + G_Labor_Selling_Fixed)+ 
    (case G_Stock_Type when  '18k' then G_Weight_Gold 
    when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value}/750 when '14K' 
    then G_Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/750  when '8K' 
    then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 when '16K' 
    then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 when '21K' 
    then G_Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/750 when '22K' 
    then G_Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/750 when '24K' 
    then G_Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/750 Else 0 END)* 
    ( ${exchangeRates.Gold_Selling_18K}) + (case G_Stock_Type when  'Silver' 
    then G_Weight_Gold Else 0 End) * 
    ( ${exchangeRates.Silver_925_Selling}) )*0.01*G_Margin_Profit),
    (case G_Stock_Type when  'Platinum' then G_Weight_Gold Else 0 End),
    Collection,Model,External_Ref_Number,warehouse
    From Inventory I Where delete_flag='0'
    and Inventory_Type in ('Purchase Order') and G_Item_Type = 'Bulk' `

    if (warehouse)
        query += `AND warehouse='${warehouse}'`;
    if (Collection)
        query += `AND Collection='${Collection}'`;
    if (External_Ref_Number)
        query += `AND External_Ref_Number='${External_Ref_Number}'`;
    if (Barcode)
        query += `AND Barcode='${Barcode}'`;
    if (Inventory_Type && Inventory_Type !== "all") {
        console.log("inisde if gold or diamond");
        if (Inventory_Type === "diamond")
            query += `AND Inventory_Type IN ('Gold PO','Diamond PO','Production')`;
        if (Inventory_Type === "gold")
            query += `AND Inventory_Type IN ('Purchase Order')`;
    }
    if (exludeOthers)
        query += `AND G_Stock_Type <> 'Other'`;
    if (Model)
        query += `AND Model LIKE '%${Model}%'`;
    if (allDates === false) {
        console.log("ALL dates log", allDates);
        if (fromDate && toDate)
            query += `AND entry_date BETWEEN '${fromDate}' AND '${toDate}'`
    }
    if (CT_ID)
        query += `AND CT_ID='${CT_ID}'`;
    if (S_ID)
        query += `AND S_ID='${S_ID}'`;
    if (quantity === "greaterThanZero")
        query += `AND QTY > 0`;
    else if (quantity === "lessThanNumber")
        query += `AND QTY <= '${quantityLessThan}'`;
    if (Description)
        query += `AND Description like '%${Description}%'`;
    if (currency && currency !== "all") {
        if (currency === "secondary")
            query += `AND Secondary_Currency_Flag='1'`;
        if (currency === "primary")
            query += `AND Secondary_Currency_Flag='0'`;
    }


    const result = await db.query(query);
    const inputObject = result[0];
    const flatArray = [];
    let T_Equivalent_Platinum = 0;
    let T_Equivalent_18 = 0;
    let T_Equivalent_Silver = 0;
    let T_Total_Labor_Cost_Price = 0;
    let T_Total_Stones_Cost_Price = 0;
    let T_Total_Cost = 0;
    let T_Total_Selling_Price = 0;
    let T_Total_Qty = 0;
    let T_Total_Carats = 0;
    let T_Equivalent_995 = 0;
    for (const key in inputObject) {
        if (inputObject.hasOwnProperty(key)) {
            T_Equivalent_Platinum += inputObject[key]['Equivalent_Platinum'] || 0;
            T_Equivalent_18 += inputObject[key]['Equivalent_18K'] || 0;
            T_Equivalent_Silver += inputObject[key]['Equivalent_Silver'] || 0;
            T_Total_Labor_Cost_Price += inputObject[key]['Total_Labor'] || 0;
            T_Total_Stones_Cost_Price += inputObject[key]['Total_DiamondsOrStones'] || 0;
            T_Total_Cost += inputObject[key]['Total_Cost'] || 0;
            T_Total_Selling_Price += inputObject[key]['Total_Selling'] || 0;
            T_Total_Qty += inputObject[key]['Qty'] || 0;
            T_Total_Carats = T_Total_Carats + (inputObject[key]['Carat_Part3'] * inputObject[key]['Qty']) || 0;
            T_Total_Carats = T_Total_Carats + (inputObject[key]['Carat_Part2'] * inputObject[key]['Qty']) || 0;
            T_Total_Carats = T_Total_Carats + (inputObject[key]['Carat_Part1'] * inputObject[key]['Qty']) || 0;

            if (inputObject[key].hasOwnProperty('Entry_Date')) {
                inputObject[key].Entry_Date = moment.utc(inputObject[key].Entry_Date).format('DD-MMM-yyyy, HH:mm:ss');
            }
            flatArray.push(inputObject[key]);
        }
    }
    T_Equivalent_995 = (T_Equivalent_18 * 750) / Frm_Main.Main_Gold_Fund_Type;
    const totals = {
        T_Equivalent_Platinum: T_Equivalent_Platinum.toFixed(2),
        T_Equivalent_18: T_Equivalent_18.toFixed(2),
        T_Equivalent_Silver: T_Equivalent_Silver.toFixed(2),
        T_Total_Labor_Cost_Price: T_Total_Labor_Cost_Price.toFixed(2),
        T_Total_Stones_Cost_Price: T_Total_Stones_Cost_Price.toFixed(2),
        T_Total_Cost: T_Total_Cost.toFixed(2),
        T_Total_Selling_Price: T_Total_Selling_Price.toFixed(2),
        T_Total_Qty: T_Total_Qty.toFixed(2),
        T_Total_Carats: T_Total_Carats.toFixed(2),
        T_Equivalent_995: T_Equivalent_995.toFixed(2),
    }

    res.json({records: flatArray, totals: totals});
};

const getInventoryReportPerCategory = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    const dbConfig = JSON.parse(decodedString);

    // Parse the fromDate and toDate parameters from the request body
    const {
        warehouse, Collection,
        External_Ref_Number, Barcode,
        Inventory_Type, exludeOthers,
        Model, allDates, fromDate, toDate,
        CT_ID, S_ID, quantity, quantityLessThan,
        Description, currency, systemConfiguration, exchangeRates
    } = req.body;
    console.log(exchangeRates);
    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    let query = ``;

    query += `
    Select Temp.Category, Sum(Temp.TotalCount) as [TotalCount],sum(Temp.TotalWeight) as [TotalWeight] 
    from (Select Category,sum(Qty) as [TotalCount], 
    Sum(case when  G_Item_Type = 'Piece' then (G_Weight_Gold+ G_Weight_Gold*0.01*G_Loss) 
    else (G_Weight_Gold+ G_Weight_Gold*0.01*G_Loss)*qty End) as [TotalWeight]
    From Inventory I Where delete_flag ='0' and Inventory_Type in ('Purchase Order')`
    if (warehouse)
        query += `AND warehouse='${warehouse}'`;
    if (Collection)
        query += `AND Collection='${Collection}'`;
    if (Barcode)
        query += `AND Barcode='${Barcode}'`;
    if (Inventory_Type && Inventory_Type !== "all") {
        if (Inventory_Type === "diamond")
            query += `AND Inventory_Type IN ('Gold PO','Diamond PO','Production')`;
        if (Inventory_Type === "gold")
            query += `AND Inventory_Type IN ('Purchase Order')`;
    }
    if (Model)
        query += `AND Model LIKE '%${Model}%'`;
    if (allDates === false) {
        if (fromDate && toDate)
            query += `AND entry_date BETWEEN '${fromDate}' AND '${toDate}'`
    }
    if (CT_ID)
        query += `AND CT_ID='${CT_ID}'`;
    if (S_ID)
        query += `AND S_ID='${S_ID}'`;
    if (quantity === "greaterThanZero")
        query += `AND QTY > 0`;
    else if (quantity === "lessThanNumber")
        query += `AND QTY <= '${quantityLessThan}'`;
    if (Description)
        query += `AND Description like '%${Description}%'`;


    query += `group by category 
    Union All 
    Select  Category, sum(Qty) as [Total Count], Sum(case when  G_Item_Type = 'Piece' 
    then (G_Weight_Gold+ G_Weight_Gold*0.01*G_Loss) 
    else (G_Weight_Gold+ G_Weight_Gold*0.01*G_Loss)*qty End) as [Total Weight]
    From Inventory I Where delete_flag ='0' and Inventory_Type in ('Gold PO','Diamond PO')`

    if (warehouse)
        query += `AND warehouse='${warehouse}'`;
    if (Collection)
        query += `AND Collection='${Collection}'`;
    if (Barcode)
        query += `AND Barcode='${Barcode}'`;
    if (Inventory_Type && Inventory_Type !== "all") {
        if (Inventory_Type === "diamond")
            query += `AND Inventory_Type IN ('Gold PO','Diamond PO','Production')`;
        if (Inventory_Type === "gold")
            query += `AND Inventory_Type IN ('Purchase Order')`;
    }
    if (Model)
        query += `AND Model LIKE '%${Model}%'`;
    if (allDates === false) {
        if (fromDate && toDate)
            query += `AND entry_date BETWEEN '${fromDate}' AND '${toDate}'`
    }
    if (CT_ID)
        query += `AND CT_ID='${CT_ID}'`;
    if (S_ID)
        query += `AND S_ID='${S_ID}'`;
    if (quantity === "greaterThanZero")
        query += `AND QTY > 0`;
    else if (quantity === "lessThanNumber")
        query += `AND QTY <= '${quantityLessThan}'`;
    if (Description)
        query += `AND Description like '%${Description}%'`;

    query += `group by category 
    Union All 
    Select Category ,sum(Qty) as [Total Count],  Sum( T_Equivalent_Gold_18K*Qty)
    From Inventory I Where delete_flag ='0' and Inventory_Type in ('Production')`

    if (warehouse)
        query += `AND warehouse='${warehouse}'`;
    if (Collection)
        query += `AND Collection='${Collection}'`;
    if (Barcode)
        query += `AND Barcode='${Barcode}'`;
    if (Inventory_Type && Inventory_Type !== "all") {
        if (Inventory_Type === "diamond")
            query += `AND Inventory_Type IN ('Gold PO','Diamond PO','Production')`;
        if (Inventory_Type === "gold")
            query += `AND Inventory_Type IN ('Purchase Order')`;
    }
    if (Model)
        query += `AND Model LIKE '%${Model}%'`;
    if (allDates === false) {
        if (fromDate && toDate)
            query += `AND entry_date BETWEEN '${fromDate}' AND '${toDate}'`
    }
    if (CT_ID)
        query += `AND CT_ID='${CT_ID}'`;
    if (S_ID)
        query += `AND S_ID='${S_ID}'`;
    if (quantity === "greaterThanZero")
        query += `AND QTY > 0`;
    else if (quantity === "lessThanNumber")
        query += `AND QTY <= '${quantityLessThan}'`;
    if (Description)
        query += `AND Description like '%${Description}%'`;

    query += `group by category
    ) as Temp Group by Temp.Category`


    const result = await db.query(query);
    const inputObject = result[0];
    const flatArray = [];

    for (const key in inputObject) {
        if (inputObject.hasOwnProperty(key)) {
            flatArray.push(inputObject[key]);
        }
    }

    res.json({records: flatArray});
};

const loadGemsFilters = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    const dbConfig = JSON.parse(decodedString);

    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    try {
        const [stoneNames, clarity, colors] = await Promise.all([
            executeQuery(`select Name FROM Setup_Stone_Names  Order by Name asc`, db),
            executeQuery(`select Diamond_Clarity FROM Setup_Diamond_Clarity  Order by ID asc`, db),
            executeQuery(`select Diamond_Color FROM Setup_Diamond_Color  Order by ID asc`, db),
        ]);
        const data = {
            stoneNames: stoneNames[0].map(_stone => _stone.Name),
            clarity: clarity[0].map(_clarity => _clarity.Diamond_Clarity),
            colors: colors[0].map(_color => _color.Diamond_Color)
        };
        const shapes = ["Rough", "Asscher", "Asshcer Sq.Emerald", "Baguette", "Briolette", "Bullets", "Calf", "Cushion (All)", "Cushion Brilliant", "Cushion Modified", "Emerald", "European Cut", "Fancy Cut", "Flanders", "Half Moon", "Heart", "Hexagonal", "Kite", "Lozenge", "Marquise", "Mixed", "Octagonal", "Old Miner", "Other", "Oval", "Pear", "Pentagonal", "Princess", "Radiant", "Rectangular", "Rose", "Round", "Round Brilliant", "Sheild", "Square", "Square Radiant", "Star", "Tapered Baguette", "Tapered Bullet", "Trapezoid", "Triangular", "Trilliant"]
        res.json({...data, shapes: shapes});
    } catch (err) {
        console.error('Error executing SQL queries: ' + err);
        res.status(500).json({error: 'An error occurred'});
    }
}

const getSystemConfiguration = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    const dbConfig = JSON.parse(decodedString);
    
    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    try {
        const [config] = await Promise.all([
            executeQuery(`SELECT top 1 * FROM TJS_CONFIG`, db),
        ]);

        // res.json(config[0][0]['Currency_Control'].replace(/\s/g, ""));
        res.json({...config[0][0]});
    } catch (err) {
        console.error('Error executing SQL queries: ' + err);
        res.status(500).json({error: 'An error occurred'});
    }
}

const getCatalogReport = async (req, res) => {
    const base64String = req.header('Information');
    const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
    const dbConfig = JSON.parse(decodedString);

    // Parse the fromDate and toDate parameters from the request body
    const {
        warehouse, Collection,
        External_Ref_Number, Barcode,
        Inventory_Type,
        allDates, fromDate, toDate,
        CT_ID, S_ID, quantity, quantityLessThan, selectedPriceRadio,
        priceMax, priceMin, Description,
        currency, systemConfiguration, exchangeRates
    } = req.body;
    console.log(systemConfiguration);
    const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

    let query = `select Image_DB,`;
    if (Inventory_Type === "diamond") {
        query += `Entry_Date,Barcode, Category, Description,Inventory_Type,G_Item_Type,
        Qty,G_Stock_Type,G_Weight_Gold, G_Loss,G_Stock_Type2,G_Weight_Gold2,G_Loss2,MD_Carat 
        as [Carat Part1], OD_Carat as [Carat Part2], CS_Carat as [Carat Part3],Gold_Ounce,
        Silver_Ounce,Fixed_Selling_Price,T_Equivalent_Gold_18K  as [Equivalent 18K],
        T_Equivalent_Silver_952  as [Equivalent Silver],T_Total_Labor  as [Total Labor],
        T_Total_Diamonds_Stones  as [Total Diamonds/Stones],T_Total_Cost   as [Total Cost],
        T_Profit_Percentage,T_Total_Selling   as [Total Selling],(Select Specs = STUFF(
        (Select char(10) + temp.Specs from(Select    Case When Temp1.Stones = 0 Then '' 
        Else Cast(Temp1.Stones as varchar(10)) End + ' ' + Temp1.Stone_Type  + Case  Temp1.Cut 
        when '' then '' else ', '+ Temp1.Cut  + ' cut,' end + Temp1.Dimensions+ ' '+ Case  
        Approximate_Weight when '1' then 'Total Approximate Weight ' else 'Total Known Weight ' end 
        + CAST(Temp1.Carat as varchar(10)) + 'ct' + Case  Temp1.Color when '' then '' when ' ' 
        then '' else ',Colour ' +Temp1.Color  end + Case  Temp1.Clarity when '' then '' when ' ' 
        then '' else ', Claritiy ' +Temp1.Clarity  end+ ' ' +  Temp1.Certificate_Number as [Specs] 
        From(Select SUM(CASE WHEN isnumeric(ISD.Carat) <> 0 THEN CAST(ISD.Carat AS float) ELSE 0 END)
        as [Carat],SUM(CASE WHEN isnumeric(ISD.Stones) <> 0 THEN CAST(ISD.Stones AS float) ELSE 0 END)
        as [Stones],isd.Stone_Type, isd.Cut,isd.Dimensions,Approximate_Weight, isd.Color 
        ,isd.Clarity,isd.Certificate_Number From Inventory_Stone_Details ISD Where 
        ISD.Inv_ST_MID = I.Inv_ST_MID  and    I.Inv_ST_MID <>'0' and  I.Inv_ST_MID is not null  
        Group by isd.Stone_Type, isd.Cut,isd.Dimensions,Approximate_Weight, isd.Color ,
        isd.Clarity,isd.Certificate_Number)temp1) tempFOR XML PATH ('')), 1, 1, '') )
        as [Specs] ,T_Equivalent_Platinum  as [Equivalent Platinum],Collection,T_Total_Selling_WS,
        G_Tagged_Weight_Gold,Remarks From Inventory I Where delete_flag='0'  and  
        Inventory_Type in ('Diamond PO','Gold PO') and Show_Catalog='1'  `
    } else {
        query += `Entry_Date,Barcode, Category, Description,Inventory_Type,G_Item_Type,Qty,
        G_Stock_Type,G_Weight_Gold, G_Loss,G_Stock_Type2,G_Weight_Gold2,G_Loss2,MD_Carat as 
        [Carat Part1], OD_Carat as [Carat Part2], CS_Carat as [Carat Part3],Gold_Ounce,Silver_Ounce,
        Fixed_Selling_Price,T_Equivalent_Gold_18K  as [Equivalent 18K],lent_Silver_952  
        as [Equivalent Silver],T_Total_Labor  as [Total Labor],T_Total_Diamonds_Stones  
        as [Total Diamonds/Stones],T_Total_Cost   as [Total Cost],T_Profit_Percentage,T_Total_Selling   
        as [Total Selling],(Select Specs = STUFF((Select char(10) + temp.Specs from 
                ( Select isnull(I1.Prefix1,'')  + ' ' + CAST(I1.MD_Carat as varchar(10)) + '(CT) ' +isnull(I1.MD_Specs,'') + ' ' + CAST(I1.MD_Stones_Qty as varchar(10)) + '(st)' as [Specs] From Inventory I1 Where I1.ID = I.ID and I1.MD_Carat is not null and I1.MD_Carat <> '0'
       union all Select  isnull(I2.Prefix2,'') + '' + CAST(I2.OD_Carat as varchar(10)) + '(CT) ' +isnull(I2.OD_Specs,'') + ' ' + CAST(I2.OD_Stones_Qty as varchar(10)) + '(st)' From Inventory I2 Where i2.ID = I.ID and I2.OD_Carat is not null and I2.OD_Carat <>'0'
  union all Select  isnull(I3.Prefix3,'') + '' + CAST(I3.CS_Carat as varchar(10)) + '(CT) ' +isnull(I3.CS_Specs,'') + ' ' + CAST(I3.CS_Stones_Qty as varchar(10)) + '(st)' From Inventory I3 Where I3.ID = I.ID  and I3.CS_Carat is not null and I3.CS_Carat <>'0'
union all Select   CAST(isd.Stones as varchar(10)) + ' ' + isd.Stone_Type  + 
Case  isd.Cut when '' then '' else ', '+ isd.Cut  + ' cut,' end + isd.Dimensions+ ' '+ 
Case  Approximate_Weight when '1' then 'Total Approximate Weight ' else 'Total Known Weight ' end  + CAST(isd.Carat as varchar(10)) + 'ct' +
Case  isd.Color when '' then '' when ' ' then '' else ', Colour ' +isd.Color  end + Case  isd.Clarity when '' then '' when ' ' then '' else ',
Claritiy ' +isd.Clarity  end+ ' ' +  isd.Certificate_Number 
From Inventory_Stone_Details ISD Where ISD.Inv_ST_MID = I.Inv_ST_MID  and    I.Inv_ST_MID <>'0' and  I.Inv_ST_MID is not null  
union all Select  'Size:' + I4.G_Size From Inventory I4 Where I4.ID = I.ID  and I4.G_Size <>'') temp
                FOR XML PATH ('')), 1, 1, ''
               ) )
               as [Specs] ,T_Equivalent_Platinum  as [Equivalent Platinum],Collection,T_Total_Selling_WS,G_Tagged_Weight_Gold
,Remarks 
        From Inventory I Where delete_flag='0'  and  Inventory_Type in ('Diamond PO','Gold PO') and Show_Catalog='1'`
    }


    const result = await db.query(query);
    const inputObject = result[0];
    const flatArray = [];

    for (const key in inputObject) {
        if (inputObject.hasOwnProperty(key)) {
            flatArray.push(inputObject[key]);
        }
    }

    res.json({records: flatArray});
};

// Helper function to execute a single query
const executeQuery = (query, db) => {
    return new Promise((resolve, reject) => {
        console.log("Promise");
        // console.log(db);
        db.query(query).then(result => {
            console.log(result);
            resolve(result);
        }).catch(error => {
            console.log("Error", error);
            reject(error);
        });
    });
}


module.exports = {
    getSalesReport,
    loadExpense,
    getExpenseReport,
    loadFilters,
    getInventoryReport,
    getInventoryReportPerCategory,
    loadGemsFilters,
    getSystemConfiguration,
    getExchangeRate
};
