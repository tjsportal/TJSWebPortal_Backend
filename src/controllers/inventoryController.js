const { getDbObject } = require("../../helper/dbConnector");
const moment = require("moment");

const getInventoryItem = async (req, res) => {

    try {


        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);

        // Parse the fromDate and toDate parameters from the request body
        const {
            T_S_REF_NUMBER,
            T_S_External_Ref_Number,
            systemConfiguration,
            exhangeRates,
            RowCount
        } = req.body;


        const db = await getDbObject(dbConfig.db_host, dbConfig.db_catalog, dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        let query = `Select Top 10 Inventory_Type,G_Item_Type,ID,T_Total_Selling,Fixed_Selling_Price,
        Description,Warehouse,Image_DB,qty,Secondary_Currency_Flag,Default_Discount,Virtual_Cost_Price,
        T_Overall_Cost,T_Total_Cost,Fixed_Cost_Price, T_Overall_Cost,T_Equivalent_Gold_18K, T_Equivalent_Silver_952,T_Equivalent_Platinum
        From Inventory
        where delete_flag='0'   `

        if (T_S_REF_NUMBER && T_S_REF_NUMBER.trim() !== "") {
            query += `  And Barcode='${T_S_REF_NUMBER.trim()}'   `
        }

        if (T_S_External_Ref_Number && T_S_External_Ref_Number.trim() !== "") {
            query += `  And External_Ref_Number='${T_S_External_Ref_Number.trim()}'   `
        }

        query +=` order by ID asc `;

        let T_DETAILS = ""

        let Appraisal_Remarks = ""
        let Appraisal_Details = ""
        let Ingredients2 = ""

        const result = await db.query(query);
        const inputObject = result[0];
        const flatArray = [];

        for (const key in inputObject) {
            if (inputObject.hasOwnProperty(key)) {
                if (inputObject[key].hasOwnProperty('Entry_Date')) {
                    inputObject[key].Entry_Date = moment(inputObject[key].Entry_Date).format('DD-MMM-yyyy, HH:MM:SS');
                }
                flatArray.push(inputObject[key]);
            }

        }

        if (flatArray.length > 0 && flatArray[RowCount]) {


            const dsResult = flatArray[RowCount]

            let Inventory_Type = dsResult["Inventory_Type"]
            let Item_Type = dsResult["G_Item_Type"]
            let Inventory_ID = dsResult["ID"]

            let Total_Selling_Price = dsResult["T_Total_Selling"]
            let Fixed_Selling_Price = dsResult["Fixed_Selling_Price"]

            let Total_Cost_Price = dsResult["T_Total_Cost"]

            let Default_Discount = dsResult["Default_Discount"]
            let Virtual_Cost_Price = dsResult["Virtual_Cost_Price"]


            let T_Description = dsResult["Description"]
            let T_Warehouse = dsResult["Warehouse"]
            let T_QTY = dsResult["qty"]
            let Stock_Secondary_Currency_Flag = dsResult["Secondary_Currency_Flag"]
            let Fixed_Cost_Price_Flag = dsResult["Fixed_Cost_Price"]
            let Overall_Cost = dsResult["T_Overall_Cost"]


            let Equivalent_Gold_18K = dsResult["T_Equivalent_Gold_18K"]
            let Equivalent_Silver_952 = dsResult["T_Equivalent_Silver_952"]
            let Equivalent_Platinum = dsResult["T_Equivalent_Platinum"]
            let Stock_ID = dsResult["ID"]

            let T_Selling_Price = ''
            if (Inventory_Type === "Purchase Order" && Item_Type === "Piece") {



                let query_sql = `Select  G_Stock_Type, G_Weight_Gold, G_Loss, G_Labor_Selling_Fixed, 
                G_Labor_Selling_Price, G_Margin_Profit,
                Fixed_Cost_Price,G_Labor_Cost_Fixed, G_Labor_Cost_Price From Inventory where ID='${Inventory_ID}'   `



                const result = await db.query(query_sql);
                const inputObject = result[0];
                const flatArray = [];

                for (const key in inputObject) {
                    if (inputObject.hasOwnProperty(key)) {
                        if (inputObject[key].hasOwnProperty('Entry_Date')) {
                            inputObject[key].Entry_Date = moment(inputObject[key].Entry_Date).format('DD-MMM-yyyy, HH:MM:SS');
                        }
                        flatArray.push(inputObject[key]);
                    }

                }

                if (flatArray.length > 0) {

                    const dsResult = flatArray[0]

                    let Stock_Type = dsResult["G_Stock_Type"]
                    let Gold_Labor_Selling_Price_Gram = dsResult["G_Labor_Selling_Price"]
                    let Gold_Labor_Selling_Price_Fixed = dsResult["G_Labor_Selling_Fixed"]
                    let Gold_Labor_Cost_Price_Gram = dsResult["G_Labor_Cost_Price"]
                    let Gold_Labor_Cost_Price_Fixed = dsResult["G_Labor_Cost_Fixed"]
                    let G_Loss = dsResult["G_Loss"]


                    let Fixed_Cost_Price_Flag = dsResult["Fixed_Cost_Price"]


                    let Margin_Profit = dsResult["G_Margin_Profit"]
                    let Gold_Weight = dsResult["G_Weight_Gold"]

                    T_DETAILS = Stock_Type + " " + Gold_Weight + "(g)"



                    Gold_Weight = parseFloat(Gold_Weight) + parseFloat(Gold_Weight) * 0.01 * parseFloat(G_Loss)



                    if (Stock_Secondary_Currency_Flag.trim() === "1") {
                        const currencyControl = systemConfiguration.Currency_Control
                        const LBP_Rate_Sell = exhangeRates.LBP_Rate_Sell;

                        if (currencyControl === "Multiply") {
                            Gold_Labor_Selling_Price_Gram = parseFloat(Gold_Labor_Selling_Price_Gram) * parseFloat(LBP_Rate_Sell);
                            Gold_Labor_Selling_Price_Fixed = parseFloat(Gold_Labor_Selling_Price_Fixed) * parseFloat(LBP_Rate_Sell);
                        } else {
                            Gold_Labor_Selling_Price_Gram = parseFloat(Gold_Labor_Selling_Price_Gram) / parseFloat(LBP_Rate_Sell);
                            Gold_Labor_Selling_Price_Fixed = parseFloat(Gold_Labor_Selling_Price_Fixed) / parseFloat(LBP_Rate_Sell);
                        }

                        Gold_Labor_Selling_Price_Gram = parseFloat(Gold_Labor_Selling_Price_Gram.toFixed(2));
                        Gold_Labor_Selling_Price_Fixed = parseFloat(Gold_Labor_Selling_Price_Fixed.toFixed(2));
                    }

                    let Price = ''
                    let Selling_Price_Gram = ''

                    if (Stock_Type === "18K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_18K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_18K;
                    } else if (Stock_Type === "14K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_14K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_14K;

                    } else if (Stock_Type === "9K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_9K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_9K;

                    } else if (Stock_Type === "21K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_21K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_21K;

                    } else if (Stock_Type === "22K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_22K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_22K;

                    } else if (Stock_Type === "24K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_24K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_24K;

                    } else if (Stock_Type.includes("K")) {

                        let St_Type = parseInt(Stock_Type.replace("K", ""));
                        Price = (Gold_Labor_Selling_Price_Gram + (parseFloat(exhangeRates.Gold_Selling_18K) * St_Type / 18));
                        Selling_Price_Gram = (parseFloat(exhangeRates.Gold_Selling_18K) * St_Type / 18);

                    } else if (Stock_Type === "Silver") {
                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Silver_925_Selling));
                    }




                    // Calculate Price * Weight
                    Price = (parseFloat(Price) * parseFloat(Gold_Weight)).toString();

                    // Retrieve Margin Profit configuration setting
                    const marginProfitConfig = systemConfiguration.Margin_Profit;

                    // Calculate T_Selling_Price based on Margin Profit configuration
                    if (marginProfitConfig === "Multiplier") {
                        // Price after Margin profit
                        T_Selling_Price = (parseFloat(Price) * parseFloat(Margin_Profit) + parseFloat(Gold_Labor_Selling_Price_Fixed)).toString();
                    } else if (marginProfitConfig === "Percentage") {
                        // Price after Margin profit
                        T_Selling_Price = (parseFloat(Price) + (parseFloat(Price) * 0.01 * parseFloat(Margin_Profit) + parseFloat(Gold_Labor_Selling_Price_Fixed))).toString();
                    }

                    // Format T_Selling_Price as "Standard"
                    T_Selling_Price = parseFloat(T_Selling_Price).toFixed(2);
                }

                Total_Selling_Price = T_Selling_Price;
            }

            if (Inventory_Type === "Purchase Order" && Item_Type === "Bulk") {


                let querySelection = `Select  G_Stock_Type, G_Weight_Gold, G_Loss, G_Labor_Selling_Fixed, G_Labor_Selling_Price, G_Margin_Profit " &
                From Inventory where ID='${Inventory_ID}'   `


                const result = await db.query(querySelection);
                const inputObject = result[0];
                const flatArray = [];

                for (const key in inputObject) {
                    if (inputObject.hasOwnProperty(key)) {
                        if (inputObject[key].hasOwnProperty('Entry_Date')) {
                            inputObject[key].Entry_Date = moment(inputObject[key].Entry_Date).format('DD-MMM-yyyy, HH:MM:SS');
                        }
                        flatArray.push(inputObject[key]);
                    }

                }

                if (flatArray.length > 0) {

                    const dsResult = flatArray[0]

                    let Stock_Type = dsResult["G_Stock_Type"]
                    let Gold_Labor_Selling_Price_Gram = dsResult["G_Labor_Selling_Price"]
                    let Gold_Labor_Selling_Price_Fixed = dsResult["G_Labor_Selling_Fixed"]
                    let Gold_Labor_Cost_Price_Gram = dsResult["G_Labor_Cost_Price"]
                    let Gold_Labor_Cost_Price_Fixed = dsResult["G_Labor_Cost_Fixed"]
                    let G_Loss = dsResult["G_Loss"]

                    let G_Weight_Gold = dsResult["G_Weight_Gold"]

                    let Margin_Profit = dsResult["G_Margin_Profit"]



                    if (Stock_Secondary_Currency_Flag.trim() === "1") {
                        const currencyControl = systemConfiguration.Currency_Control

                        const LBP_Rate_Sell = parseFloat(exhangeRates.LBP_Rate_Sell);

                        if (currencyControl === "Multiply") {
                            Gold_Labor_Selling_Price_Gram = parseFloat(Gold_Labor_Selling_Price_Gram) * parseFloat(LBP_Rate_Sell);
                            Gold_Labor_Selling_Price_Fixed = parseFloat(Gold_Labor_Selling_Price_Fixed) * parseFloat(LBP_Rate_Sell);
                        } else {
                            Gold_Labor_Selling_Price_Gram = parseFloat(Gold_Labor_Selling_Price_Gram) / parseFloat(LBP_Rate_Sell);
                            Gold_Labor_Selling_Price_Fixed = parseFloat(Gold_Labor_Selling_Price_Fixed) / parseFloat(LBP_Rate_Sell);
                        }

                        Gold_Labor_Selling_Price_Gram = parseFloat(Gold_Labor_Selling_Price_Gram.toFixed(2));
                        Gold_Labor_Selling_Price_Fixed = parseFloat(Gold_Labor_Selling_Price_Fixed.toFixed(2));
                    }

                    T_DETAILS = Stock_Type + " " + G_Weight_Gold + "(g)";



                    let Price = ''
                    let Selling_Price_Gram = ''

                    if (Stock_Type === "18K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_18K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_18K;
                    } else if (Stock_Type === "14K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_14K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_14K;

                    } else if (Stock_Type === "9K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_9K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_9K;

                    } else if (Stock_Type === "21K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_21K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_21K;

                    } else if (Stock_Type === "22K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_22K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_22K;

                    } else if (Stock_Type === "24K") {

                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Gold_Selling_24K));
                        Selling_Price_Gram = exhangeRates.Gold_Selling_24K;

                    } else if (Stock_Type.includes("K")) {

                        let St_Type = parseInt(Stock_Type.replace("K", ""));
                        Price = (Gold_Labor_Selling_Price_Gram + (parseFloat(exhangeRates.Gold_Selling_18K) * St_Type / 18));
                        Selling_Price_Gram = (parseFloat(exhangeRates.Gold_Selling_18K) * St_Type / 18);

                    } else if (Stock_Type === "Silver") {
                        Price = (parseFloat(Gold_Labor_Selling_Price_Gram) + parseFloat(exhangeRates.Silver_925_Selling));
                    }




                    // Calculate Price * Weight
                    Price = (parseFloat(Price) * parseFloat(Gold_Weight)).toString();

                    // Retrieve Margin Profit configuration setting
                    const marginProfitConfig = systemConfiguration.Margin_Profit;

                    // Calculate T_Selling_Price based on Margin Profit configuration
                    if (marginProfitConfig === "Multiplier") {
                        // Price after Margin profit
                        T_Selling_Price = (parseFloat(Price) * parseFloat(Margin_Profit)).toString();
                    } else if (marginProfitConfig === "Percentage") {
                        // Price after Margin profit
                        T_Selling_Price = (parseFloat(Price) + (parseFloat(Price) * 0.01 * parseFloat(Margin_Profit))).toString();
                    }

                    // Format T_Selling_Price as "Standard"
                    T_Selling_Price = parseFloat(T_Selling_Price).toFixed(2);
                    T_Selling_Price = T_Selling_Price + "/g"


                    if (Gold_Labor_Selling_Price_Fixed === "0") {
                        T_Selling_Price = T_Selling_Price + " + FxdPrc:" + Gold_Labor_Selling_Price_Fixed
                    }

                    Total_Selling_Price = T_Selling_Price;
                }




            }

            if (Inventory_Type === "Diamond PO" || Inventory_Type === "Gold PO") {



                let query_sql = `Select Prefix1,MD_Carat,MD_Specs, MD_Stones_Qty From Inventory Where ID = '${Inventory_ID}' and MD_Carat is not null and MD_Carat <> '0'
               union all Select Prefix2,OD_Carat,OD_Specs, OD_Stones_Qty From Inventory Where ID = '${Inventory_ID}' and OD_Carat is not null and OD_Carat <>'0'
                union all Select Prefix3,CS_Carat,CS_Specs, CS_Stones_Qty From Inventory Where ID = '${Inventory_ID}'  and CS_Carat is not null and CS_Carat <>'0'`




                const result = await db.query(query_sql);
                const inputObject = result[0];
                const flatArray = [];

                for (const key in inputObject) {
                    if (inputObject.hasOwnProperty(key)) {
                        if (inputObject[key].hasOwnProperty('Entry_Date')) {
                            inputObject[key].Entry_Date = moment(inputObject[key].Entry_Date).format('DD-MMM-yyyy, HH:MM:SS');
                        }
                        flatArray.push(inputObject[key]);
                    }

                }


                if (flatArray.length > 0) {

                    if (systemConfiguration.DIAMOND_ITEMS_STONE_DETAILS_FLAG === "1") {

                        let selection_query = ` Select  Appraisal_Remarks,Appraisal_Details, Carat, Cut, Clarity, Color, Stones, Stone_Type,
                        Dimensions, Certificate_Number, Approximate_Weight,Certificate_Number
                        FROM     Inventory_Stone_Details 
                        Where  Inv_ST_MID in (Select Inv_ST_MID from Inventory where ID='${Inventory_ID}' ) `



                        const result = await db.query(selection_query);
                        const inputObject = result[0];



                        const flatArray = [];



                        for (const key in inputObject) {
                            if (inputObject.hasOwnProperty(key)) {
                                if (inputObject[key].hasOwnProperty('Entry_Date')) {
                                    inputObject[key].Entry_Date = moment(inputObject[key].Entry_Date).format('DD-MMM-yyyy, HH:MM:SS');
                                }
                                flatArray.push(inputObject[key]);
                            }

                        }


                        flatArray.forEach((dsResult, index) => {

                            const {
                                Appraisal_Details,
                                Appraisal_Remarks,
                                Stones: ST_Count,
                                Cut,
                                Dimensions: Dimm,
                                Carat: Wt,
                                Color,
                                Clarity,
                                Approximate_Weight,
                                Stone_Type: St_Type,
                                Certificate_Number
                            } = dsResult;



                            if (Approximate_Weight.trim() === "1") {
                                Ingredients2 += `${ST_Count} ${St_Type}, ${Cut} cut,`;

                                if (Dimm) {
                                    Ingredients2 += Dimm;
                                }

                                if (Wt && Wt !== "0") {
                                    Ingredients2 += `, total approximate weight ${Wt}ct`;
                                }

                                if (Color) {
                                    Ingredients2 += `, colour ${Color}`;
                                }

                                if (Clarity) {
                                    Ingredients2 += `, clarity ${Clarity}`;
                                }

                                if (Certificate_Number) {
                                    Ingredients2 += `, ${Certificate_Number}`;
                                }

                                Ingredients2 += "\n\n";
                            } else {
                                Ingredients2 += `${ST_Count} ${St_Type}, ${Cut} cut,`;

                                if (Dimm) {
                                    Ingredients2 += Dimm;
                                }

                                if (Wt && Wt !== "0") {
                                    Ingredients2 += `, total known weight ${Wt}ct`;
                                }

                                if (Color) {
                                    Ingredients2 += `, colour ${Color}`;
                                }

                                if (Clarity) {
                                    Ingredients2 += `, clarity ${Clarity}`;
                                }

                                if (Certificate_Number) {
                                    Ingredients2 += `, ${Certificate_Number}`;
                                }

                                Ingredients2 += "\n";
                            }

                            // Now you can use Ingredients2 as needed within this forEach loop.
                        });
                    }

                    else {


                        flatArray.forEach((dsResult, index) => {


                            let Prefix = dsResult["Prefix1"]
                            let Carat = dsResult["MD_Carat"]
                            let Specs = dsResult["MD_Specs"]
                            let Stone_Qty = dsResult["MD_Stones_Qty"]



                            if (Prefix !== "") {
                                Ingredients2 += Prefix.trim();
                            }

                            if (Carat !== "" && Carat !== "0" && Carat !== "0.00") {
                                if (Prefix !== "") {
                                    Ingredients2 += ", ";
                                }
                                Ingredients2 += Carat + "(ct)";
                            }

                            if (Stone_Qty !== "" && Stone_Qty !== "0") {
                                if (Carat !== "" && Carat !== "0" && Carat !== "0.00") {
                                    Ingredients2 += ", ";
                                }
                                Ingredients2 += Stone_Qty + " stns ";
                            }

                            if (Specs !== "") {
                                if (Carat !== "" && Carat !== "0" && Carat !== "0.00") {
                                    Ingredients2 += ", ";
                                }
                                Ingredients2 += Specs;
                            }

                            Ingredients2 += "\n";
                        })

                    }




                }


            }
            else {

                Appraisal_Remarks = ""
                Appraisal_Details = ""
                Ingredients2 = ""
                T_DETAILS = ""
            }


            if ((Inventory_Type === "Production" || Inventory_Type === "Diamond PO" || Inventory_Type === "Gold PO") && (Fixed_Selling_Price.trim() === "1")) {


                if (Stock_Secondary_Currency_Flag.trim() === "1") {

                    const currencyControl = systemConfiguration.Currency_Control;


                    if (currencyControl === "Multiply") {
                        Total_Selling_Price = Math.round(parseFloat(Total_Selling_Price) * parseFloat(exhangeRates.LBP_Rate_Sell));
                    } else {
                        Total_Selling_Price = Math.round(parseFloat(Total_Selling_Price) / parseFloat(exhangeRates.LBP_Rate_Sell));
                    }

                    T_Selling_Price = Total_Selling_Price

                }


            }

            if ((Inventory_Type === "Production" || Inventory_Type === "Diamond PO" || Inventory_Type === "Gold PO") && Fixed_Selling_Price.trim() === "0") {



                let inventorySqlQuery = `Select T_Equivalent_Gold_18K, T_Equivalent_Silver_952,T_Equivalent_Platinum,T_Profit_Percentage, Fixed_Cost_Price,T_Overall_Cost,T_Overall_Selling,Skip_Weight_Calculations  From Inventory where ID='${Inventory_ID}'`




                const result = await db.query(inventorySqlQuery);
                const inputObject = result[0];
                const flatArray = [];

                for (const key in inputObject) {
                    if (inputObject.hasOwnProperty(key)) {
                        if (inputObject[key].hasOwnProperty('Entry_Date')) {
                            inputObject[key].Entry_Date = moment(inputObject[key].Entry_Date).format('DD-MMM-yyyy, HH:MM:SS');
                        }
                        flatArray.push(inputObject[key]);
                    }

                }

                if (flatArray.length > 0) {

                    const dsResult = flatArray[0]

                    let T_Equivalent_Gold_18K = dsResult["T_Equivalent_Gold_18K"]
                    let T_Equivalent_Silver_952 = dsResult["T_Equivalent_Silver_952"]
                    let T_Equivalent_Platinum = dsResult["T_Equivalent_Platinum"]
                    let T_Profit_Percentage = dsResult["T_Profit_Percentage"]
                    let Fixed_Cost_Price = dsResult["Fixed_Cost_Price"]
                    let T_Overall_Cost = dsResult["T_Overall_Cost"]
                    let T_Overall_Selling = dsResult["T_Overall_Selling"]
                    let Skip_Weight_Calculations = dsResult["Skip_Weight_Calculations"]

                    let Overall_Selling = T_Overall_Selling.toString().trim()


                    if (Skip_Weight_Calculations.toString().trim() === "1") {
                        T_Selling_Price = parseFloat(Overall_Selling)
                    }
                    else {
                        T_Selling_Price = (parseFloat(Overall_Selling)) + (parseFloat(T_Equivalent_Gold_18K) * parseFloat(exhangeRates.Gold_Selling_18K) + parseFloat(T_Equivalent_Silver_952) * parseFloat(exhangeRates.Silver_925_Selling) + parseFloat(T_Equivalent_Platinum) * parseFloat(exhangeRates.Platinum_Selling))
                    }



                    let Fixed_Cost_Price_Flag = Fixed_Cost_Price.toString().trim();
                    let Overall_Cost = T_Overall_Cost.toString().trim()



                    if (systemConfiguration.Margin_Profit === "Multiplier") {
                        T_Selling_Price = T_Selling_Price * parseFloat(T_Profit_Percentage)

                    }

                    else if (systemConfiguration.Margin_Profit === "Percentage") {
                        T_Selling_Price = parseFloat(T_Selling_Price) + parseFloat(T_Selling_Price) * 0.01 * parseFloat(T_Profit_Percentage)

                    }

                    if (Stock_Secondary_Currency_Flag.trim() === "1") {

                        if (systemConfiguration.Currency_Control === "Multiply") {
                            T_Selling_Price = Math.round(parseFloat(T_Selling_Price) * parseFloat(exhangeRates.LBP_Rate_Sell))
                        }

                        else {
                            T_Selling_Price = Math.round(parseFloat(T_Selling_Price) / parseFloat(exhangeRates.LBP_Rate_Sell), 2)
                        }


                    }

                    T_Selling_Price = Math.round(T_Selling_Price)
                    Total_Selling_Price = T_Selling_Price;

                }
            }

            else {


                let query_sql = `Select  Sum(Carat) as [Carat],Cut,Clarity,Color, Stone_Type,Stone_Size,Sum(Stones_Qty) as [Stones_Qty] from Production_Details 
            where PO_ID in (Select Po.Ref_Number from Production_Order PO,
                     Inventory I where I.ID='${Inventory_ID}' and I.Delete_Flag='0' and PO.ID=I.PO_ID ) and Delete_Flag='0' and carat is not null
                    Group by Cut,Clarity,Color, Stone_Type,Stone_Size`



                const result = await db.query(query_sql);
                const inputObject = result[0];
                const flatArray = [];

                for (const key in inputObject) {
                    if (inputObject.hasOwnProperty(key)) {
                        if (inputObject[key].hasOwnProperty('Entry_Date')) {
                            inputObject[key].Entry_Date = moment(inputObject[key].Entry_Date).format('DD-MMM-yyyy, HH:MM:SS');
                        }
                        flatArray.push(inputObject[key]);
                    }

                }


                if (flatArray.length > 0) {


                    flatArray.forEach((dsResult, index) => {


                        let Caratt, Cut, Clarity, Color, Stone_Type, Stone_Size, Stones_Qty;

                        Caratt = dsResult["Carat"];
                        Cut = dsResult["Cut"];
                        Clarity = dsResult["Clarity"];
                        Color = dsResult["Color"];
                        Stone_Type = dsResult["Stone_Type"];
                        Stone_Size = dsResult["Stone_Size"];
                        Stones_Qty = dsResult["Stones_Qty"];

                        if (Caratt !== "") {
                            Ingredients2 += Caratt.trim() + "(ct)";
                        }

                        if (Cut !== "") {
                            Ingredients2 += ", Cut " + Cut;
                        }

                        if (Clarity !== "") {
                            Ingredients2 += ", Clarity " + Clarity;
                        }

                        if (Color !== "") {
                            Ingredients2 += ", Color " + Color;
                        }

                        if (Stone_Type !== "") {
                            Ingredients2 += ", Stone Type " + Stone_Type;
                        }

                        if (Stones_Qty !== "") {
                            Ingredients2 += ", #Stns " + Stones_Qty;
                        }

                        Ingredients2 += "\n";

                    })

                }




            }


            res.status(200).json({ records: flatArray[RowCount], T_Selling_Price: Total_Selling_Price, details: Ingredients2 });

        }
        else {
            // No records are found

            res
                .status(200)
                .json({ records: [] });
        }







    } catch (error) {

        res
            .status(500)
            .json({ error: error });

    }



};



module.exports = {
    getInventoryItem
}
