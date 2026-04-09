const Frm_Main = {
    Stock_Type_9K_Value: 375,
    Stock_Type_14K_Value: 583,
    Stock_Type_18K_Value: 750,
    Stock_Type_21K_Value: 875,
    Stock_Type_22K_Value: 917,
    Stock_Type_24K_Value: 999.99,
    Main_Gold_Fund_Type: 995
}

const readInventory1 =
    `SELECT
    Entry_Date,
    Barcode,
    Category,
    Description,
    Inventory_Type,
    G_Item_Type,
    Qty,
    G_Stock_Type,
    G_Weight_Gold,
    G_Loss,
    G_Stock_Type2,
    G_Weight_Gold2,
    G_Loss2,
    MD_Carat AS [Carat_Part1],
    OD_Carat AS [Carat_Part2],
    CS_Carat AS [Carat_Part3],
    Gold_Ounce,
    Silver_Ounce,
    Fixed_Selling_Price,
    T_Equivalent_Gold_18K * Qty AS [Equivalent_18K],
    T_Equivalent_Silver_952 * Qty AS [Equivalent_Silver],
    T_Total_Labor * Qty AS [Total_Labor],
    T_Total_Diamonds_Stones * Qty AS [Total_DiamondsOrStones],
    T_Total_Cost * Qty AS [Total_Cost],
    T_Profit_Percentage,
    T_Total_Selling * Qty AS [Total_Selling],
    T_Equivalent_Platinum * Qty AS [Equivalent_Platinum],
    Collection,
    Model,
    External_Ref_Number,
    warehouse
    FROM
    Inventory I
    WHERE
    delete_flag = '0'
    AND (Skip_Weight_Calculations = '0' OR Skip_Weight_Calculations IS NULL)
    AND Inventory_Type IN ('Gold PO', 'Diamond PO', 'Production')
    `;

const readInventory2 =
    `SELECT
    Entry_Date,
    Barcode,
    Category,
    Description,
    Inventory_Type,
    G_Item_Type,
    Qty,
    G_Stock_Type,
    G_Weight_Gold,
    G_Loss,
    G_Stock_Type2,
    G_Weight_Gold2,
    G_Loss2,
    MD_Carat AS [Carat_Part1],
    OD_Carat AS [Carat_Part2],
    CS_Carat AS [Carat_Part3],
    Gold_Ounce,
    Silver_Ounce,
    Fixed_Selling_Price,
    (
        (CASE G_Stock_Type
            WHEN '18k' THEN G_Weight_Gold * Qty
            WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750
            WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750
            WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750
            WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750
            WHEN '9K' THEN G_Weight_Gold * Qty * ${Frm_Main.Stock_Type_9K_Value} / 750
            WHEN '14K' THEN G_Weight_Gold * Qty * ${Frm_Main.Stock_Type_14K_Value} / 750
            WHEN '21K' THEN G_Weight_Gold * Qty * ${Frm_Main.Stock_Type_21K_Value} / 750
            WHEN '22K' THEN G_Weight_Gold * Qty * ${Frm_Main.Stock_Type_22K_Value} / 750
            WHEN '24K' THEN G_Weight_Gold * Qty * ${Frm_Main.Stock_Type_24K_Value} / 750
            ELSE 0
        END)
        +
        (CASE G_Stock_Type2
            WHEN '18k' THEN G_Weight_Gold2 * Qty
            WHEN '8K' THEN G_Weight_Gold2 * Qty * 333 / 750
            WHEN '10K' THEN G_Weight_Gold2 * Qty * 417 / 750
            WHEN '16K' THEN G_Weight_Gold2 * Qty * 667 / 750
            WHEN '17K' THEN G_Weight_Gold2 * Qty * 708 / 750
            WHEN '9K' THEN G_Weight_Gold2 * Qty * ${Frm_Main.Stock_Type_9K_Value} / 750
            WHEN '14K' THEN G_Weight_Gold2 * Qty * ${Frm_Main.Stock_Type_14K_Value} / 750
            WHEN '21K' THEN G_Weight_Gold2 * Qty * ${Frm_Main.Stock_Type_21K_Value} / 750
            WHEN '22K' THEN G_Weight_Gold2 * Qty * ${Frm_Main.Stock_Type_22K_Value} / 750
            WHEN '24K' THEN G_Weight_Gold2 * Qty * ${Frm_Main.Stock_Type_24K_Value} / 750
            ELSE 0
        END)
    ) AS [Equivalent_18K],
    T_Equivalent_Silver_952 * Qty AS [Equivalent_Silver],
    T_Total_Labor * Qty AS [Total_Labor],
    T_Total_Diamonds_Stones * Qty AS [Total_Diamonds/Stones],
    T_Total_Cost * Qty AS [Total_Cost],
    T_Profit_Percentage,
    T_Total_Selling * Qty AS [Total_Selling],
    T_Equivalent_Platinum * Qty AS [Equivalent_Platinum],
    Collection,
    Model,
    External_Ref_Number,
    warehouse
    FROM
    Inventory I
    WHERE
    delete_flag = '0'
    AND Skip_Weight_Calculations = '1'
    AND Inventory_Type IN ('Gold PO', 'Diamond PO', 'Production')
    `

const readSales1 = `
    SELECT
        Od.Barcode,
        C.Name,
        o.I_ID AS [Inv/Ret#],
        O.O_Date AS [Date],
        o.O_ID AS [Order#],
        I.Category,
        I.Description,
        Price,
        od.Qty,
        od.qty_R,
        od.Total_Price,
        od.Item_Discount,
        od.Final_Price,
        ((Price * qty_R) - (Price * Qty_R) * 0.01 * (item_discount)) AS [Final Price After Return],
        CASE od.Stock_Type
            WHEN '9K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_9K_Value} / 750)
            WHEN '18K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 750)
            WHEN '14K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 750)
            WHEN '21K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 750)
            WHEN '22K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 750)
            WHEN '24K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 750)
            ELSE '0'
        END AS [Equiv Weight],
        CASE
            WHEN od.item_type = 'Piece' THEN (od.Cost_price * od.qty)
            ELSE od.cost_price
        END AS [Cost],
        Weight_Diamond_A,
        Weight_OS,
        Stock_Type,
        od.Inventory_Type,
        od.Invoice_Text,
        od.Weight_Silver,
        od.Weight_Platinum,
        CASE od.Stock_Type
            WHEN '9K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_9K_Value} / 750)
            WHEN '18K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 750)
            WHEN '14K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 750)
            WHEN '21K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 750)
            WHEN '22K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 750)
            WHEN '24K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 750)
            ELSE '0'
        END AS [Weight 18K],
        o.Counter,
        o.Employee,
        I.Collection,
        od.Vat_Percentage,
        od.Vat_Amount,
        I.Model,
        O.Source,
        Od.Warehouse
    FROM
        Order_Main O
    INNER JOIN
        Order_Details OD ON O.O_ID = OD.O_ID
    INNER JOIN
        Clients C ON C.ID = O.C_ID
    INNER JOIN
        Inventory I ON I.ID = od.Stock_ID
    WHERE
        od.Inventory_Type <> 'Stones'
        AND od.Delete_Flag = '0'
`;

const readSales1Union = `
   UNION All SELECT
    Od.Barcode,
    C.Name,
    ord.Return_Number AS [Inv/Ret#],
    Orr.Entry_Date AS [Date],
    o.O_ID AS [Order#],
    I.Category,
    'Returned- ' + od.Description AS Description,
    ord.Price * (-1) AS Price,
    ord.qty * (-1) AS Qty,
    ord.qty * (-1) AS qty_R,
    ord.Price * (-1) * ord.qty AS Total_Price,
    ord.Item_Discount AS Item_Discount,
    ord.Final_Price * (-1) AS Final_Price,
    ord.Final_Price * (-1) AS [Final Price After Return],
    CASE od.Stock_Type
        WHEN '9K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_9K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '18K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '14K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '21K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '22K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '24K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        ELSE '0'
    END AS [Equiv Weight],
    ord.total_Cost * (-1) AS [Cost],
    Weight_Diamond_A,
    Weight_OS,
    od.Stock_Type,
    od.Inventory_Type,
    od.Invoice_Text,
    od.Weight_Silver,
    od.Weight_Platinum,
    CASE od.Stock_Type
        WHEN '9K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_9K_Value} / 750)
        WHEN '18K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_18K_Value} / 750)
        WHEN '14K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_14K_Value} / 750)
        WHEN '21K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_21K_Value} / 750)
        WHEN '22K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_22K_Value} / 750)
        WHEN '24K' THEN (od.Weight_Gold * -${Frm_Main.Stock_Type_24K_Value} / 750)
        ELSE '0'
    END AS [Weight 18K],
    o.Counter,
    o.Employee,
    I.Collection,
    ord.Vat_Percentage,
    ord.Vat_Amount * (-1) AS Vat_Amount,
    I.Model
FROM
    Order_Main O
INNER JOIN
    Order_Details OD ON O.O_ID = OD.O_ID
INNER JOIN
    Clients C ON C.ID = O.C_ID
INNER JOIN
    Stones_Inventory I ON I.ID = od.Stock_ID
INNER JOIN
    Order_Return ord ON ord.O_ID = O.O_ID
INNER JOIN
    Order_Return Orr ON Orr.Return_Number = ord.Return_Number
WHERE
    od.Delete_Flag = '0'`;



module.exports = {
    readInventory1,
    readInventory2,
    readSales1,
    readSales1Union,
    Frm_Main
}
