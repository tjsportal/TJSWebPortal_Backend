const {getDbObject} = require("../../helper/dbConnector");
const jwt = require("jsonwebtoken");
const config = require("../config");
const {readInventory1, readSales1, readSales1Union, Frm_Main} = require("../helper/Constants");
const {executeQuery} = require("../../helper/queryExecutor");


const getGemsInventoryReport = async (req, res, next) => {

    try {


        const base64String = req.header('Information');
        console.log(base64String, "String from header");
        // console.log(token)
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');

        const dbConfig = JSON.parse(decodedString);

        const flatArray = [];

        const {
            T_S_REF_NUMBER, // Barcode
            Certificate_Flag, // certificate checked
            CT_ID, // Category
            description,
            allDates,
            fromDate,
            toDate,
            Secondary_Currency_Flag,
            S_ID,
            Warehouse,
            Collection,
            Clarity,
            Color,
            Cut,
            CB_STONE_NAME, //Stone Name
            RB_QTY_Greater_Zero, // Greater than Zero Checkbox (true/false)
            RB_QTY_Less_1, // Less then Checkbox (true/false)
            T_NUM, // Less than text field value
            RB_Carat_Between, // Carat Range Checkbox
            T_Range_Min, // Min Range Value
            T_Range_Max, // Max Range Value,
            imageLocation
        } = req.body;

        console.log("reqbody", req.body);

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password)

        let sql = ""


        //System.Configuration.ConfigurationManager.AppSettings.Get("Images Location") = "DB" 


        if (imageLocation === "DB")
            sql += " select  Image_File_Name, Image_DB, "
        else
            sql += " select  Image_File_Name, Image_File_Directory,  "


        sql += `   G.ID,Barcode, Carat, Cut As [Shape], Clarity, Color,FL, c.Category, Description, Stone_Size, Stones_Qty, NoStones_Flag,
            Finish_Cut,Finish_Polish,Finish_Symmetry,Shades,
         Purchase_Price_Carat, Discount_Cost, Purchase_Price_Carat_After_Discount, Selling_Price_Carat, Discount_Selling, 
        Selling_Price_Carat_After_Discount, Certificate_Flag, Certificate_Type,
        Certificate_Number, Cachette_Number,Shape_Directory,
Case Sell_Stone_Per_Piece When '1' Then  Selling_Price_Carat_After_Discount*Stones_Qty Else Selling_Price_Carat_After_Discount*carat End as [Total_Selling],
Case Sell_Stone_Per_Piece When '1' Then  Purchase_Price_Carat_After_Discount*Stones_Qty Else Purchase_Price_Carat_After_Discount*carat End as [Total_Cost],
S.Name,Sell_Stone_Per_Piece,Stone_Type
                 From Stones_Inventory G, suppliers S, Setup_Category C 
                  where S.Id = G.S_ID And  C.ID = G.CT_ID And g.delete_flag='0' `


        if (T_S_REF_NUMBER) {
            sql += " and Barcode='" + T_S_REF_NUMBER + "' "

        }

        if (Certificate_Flag) {
            sql += " and Certificate_Flag = '1' "
        }

        if (CT_ID) {
            sql += ` and CT_ID=+ ${CT_ID}  `
        }

        if (description) {
            sql += " and Description like '%" + description + "%'"
        }

        if (allDates === false) {
            sql += ` and G.entry_date between '${fromDate}' and '${toDate}'`
        }

        // if its true then filter it
        if (Secondary_Currency_Flag) {
            sql += " and Secondary_Currency_Flag ='1' "
        }

        if (S_ID) {
            sql += " and S_ID = '" + S_ID + "' "
        }

        if (Warehouse) {
            sql += " and warehouse='" + Warehouse + "' "
        }

        if (Collection) {
            sql += " and Collection='" + Collection + "' "
        }

        if (Clarity) {
            sql += " and Clarity='" + Clarity + "' "
        }


        if (Color) {
            sql += " and Color='" + Color + "' "
        }


        if (Cut) {
            sql += " and Cut='" + Cut + "' "
        }

        if (CB_STONE_NAME) {
            sql += " and Stone_Type='" + CB_STONE_NAME + "' "
        }


        if (RB_QTY_Greater_Zero) {
            sql += " and (( Carat > 0 and Sell_Stone_Per_Piece <> '1' ) or ( Stones_Qty > 0 and Sell_Stone_Per_Piece = '1' )  )"
        } else if (RB_QTY_Less_1 && T_NUM) {
            sql += " and ( (Carat < '" + T_NUM + "' and Sell_Stone_Per_Piece <> '1' ) or (Stones_Qty < '" + T_NUM + "' and Sell_Stone_Per_Piece = '1' ) ) "
        } else if (RB_Carat_Between) {


            if (!T_Range_Min && T_Range_Min === "" || !T_Range_Max && T_Range_Max === "") {

                res
                    .status(400)
                    .json({
                        message: "Min and Max Range are Mandatory!",
                        minMaxRangeValidationError: true
                    });

            } else {
                sql += " and ( Carat between  '" + T_Range_Min + "' and '" + T_Range_Max + "' ) "
            }

        }


        sql += " Order by Cut, Carat asc"


        const result = await executeQuery(sql, db);
        const inputObject = result[0];

        let T_Total_Stones_Cost_Price = 0;
        let T_Total_Carats = 0;
        let T_Total_Stones = 0;
        let T_Total_Estimate_Selling = 0;

        for (const key in inputObject) {
            if (inputObject[key]['Carat']) {
                if (inputObject[key]['Sell_Stone_Per_Piece'] !== 1) {
                    T_Total_Carats = T_Total_Carats + inputObject[key]['Carat'] || 0;
                } else {
                    T_Total_Carats = T_Total_Carats + (inputObject[key]['Carat'] * inputObject[key]['Stones_Qty']) || 0;
                }
            }
            if (inputObject[key]['Stones_Qty']) {
                T_Total_Stones = T_Total_Stones + inputObject[key]['Stones_Qty'] || 0;
            }
            if (inputObject[key]['Purchase_Price_Carat_After_Discount'] && inputObject[key]['Carat']) {
                if (inputObject[key]['Sell_Stone_Per_Piece'].trim() !== 1) {
                    T_Total_Stones_Cost_Price = T_Total_Stones_Cost_Price + (inputObject[key]['Purchase_Price_Carat_After_Discount'] * inputObject[key]['Carat']) || 0;
                } else {
                    T_Total_Stones_Cost_Price = T_Total_Stones_Cost_Price + (inputObject[key]['Purchase_Price_Carat_After_Discount'] * inputObject[key]['Stones_Qty']) || 0;
                }
            }
            if (inputObject[key]['Certificate_Flag']) {
                if (inputObject[key]['Sell_Stone_Per_Piece'].trim() !== 1) {
                    T_Total_Estimate_Selling = T_Total_Estimate_Selling + (inputObject[key]['Selling_Price_Carat_After_Discount'] * inputObject[key]['Carat']) || 0;
                } else {
                    T_Total_Estimate_Selling = T_Total_Estimate_Selling + (inputObject[key]['Selling_Price_Carat_After_Discount'] * inputObject[key]['Stones_Qty']) || 0;
                }
            }

            if (inputObject.hasOwnProperty(key)) {
                flatArray.push(inputObject[key]);
            }
        }

        const totals = {
            T_Total_Stones_Cost_Price : T_Total_Stones_Cost_Price,
            T_Total_Carats : T_Total_Carats,
            T_Total_Stones : T_Total_Stones,
            T_Total_Estimate_Selling : T_Total_Estimate_Selling,
        }
        res
            .status(200)
            .json({records: flatArray, totals: totals});

    } catch (error) {
        console.log("error", error)
        res
            .status(500)
            .json({message: error.message});

    }
}


module.exports = {
    getGemsInventoryReport
}
