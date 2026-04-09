sql += "Union All Select  Entry_Date, Barcode, Category, Description, Inventory_Type, G_Item_Type, Qty, G_Stock_Type, G_Weight_Gold, G_Loss, G_Stock_Type2, G_Weight_Gold2, G_Loss2, '', '', '', Gold_Ounce, Silver_Ounce, Fixed_Selling_Price, " &
       "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END), " &
       "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END), " &
       "CASE Secondary_Currency_Flag WHEN '1' THEN "

If System.Configuration.ConfigurationManager.AppSettings.Get("Currency Control") = "Multiply" Then
    sql += "(G_Labor_Cost_Price * " & Frm_Main.LBP_RATE_Buy & " * G_Weight_Gold * Qty + G_Labor_Cost_Fixed * " & Frm_Main.LBP_RATE_Buy & " * Qty) "
Else
    sql += "(G_Labor_Cost_Price / " & Frm_Main.LBP_RATE_Buy & " * G_Weight_Gold * Qty + G_Labor_Cost_Fixed / " & Frm_Main.LBP_RATE_Buy & " * Qty) "
End If

sql += "ELSE (G_Labor_Cost_Price * G_Weight_Gold * Qty + G_Labor_Cost_Fixed * Qty) END"

sql += ",'0', CASE Secondary_Currency_Flag WHEN '1' THEN "

If System.Configuration.ConfigurationManager.AppSettings.Get("Currency Control") = "Multiply" Then
    sql += "(G_Labor_Cost_Price * " & Frm_Main.LBP_RATE_Buy & " * G_Weight_Gold * Qty + G_Labor_Cost_Fixed * " & Frm_Main.LBP_RATE_Buy & " * Qty) + " &
           "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END) * (" & Frm_Main.Gold_Buying_18K_Real & ") + " &
           "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END) * (" & Frm_Main.Silver_925_Buying & ") "
Else
    sql += "(G_Labor_Cost_Price / " & Frm_Main.LBP_RATE_Buy & " * G_Weight_Gold * Qty + G_Labor_Cost_Fixed / " & Frm_Main.LBP_RATE_Buy & " * Qty) + " &
           "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END) * (" & Frm_Main.Gold_Buying_18K_Real & ") + " &
           "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END) * (" & Frm_Main.Silver_925_Buying & ") "
End If

sql += "ELSE ((G_Labor_Cost_Price * G_Weight_Gold * Qty + G_Labor_Cost_Fixed * Qty) + " &
       "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END) * (" & Frm_Main.Gold_Buying_18K_Real & ") + " &
       "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END) * (" & Frm_Main.Silver_925_Buying & ") END "

sql += ",G_Margin_Profit, CASE Secondary_Currency_Flag WHEN '1' THEN "

If System.Configuration.ConfigurationManager.AppSettings.Get("Currency Control") = "Multiply" Then
    sql += "((G_Labor_Selling_Price * " & Frm_Main.LBP_RATE_SELL & " * G_Weight_Gold * Qty + G_Labor_Selling_Fixed * " & Frm_Main.LBP_RATE_SELL & " * Qty) + " &
           "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END) * (" & Frm_Main.Gold_Selling_18K & ") + " &
           "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END) * (" & Frm_Main.Silver_925_Selling & "))  + " &
           "(((G_Labor_Selling_Price * G_Weight_Gold * Qty + G_Labor_Selling_Fixed * Qty) + " &
           "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END) * (" & Frm_Main.Gold_Selling_18K & ") + " &
           "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END) * (" & Frm_Main.Silver_925_Selling & ")) * 0.01 * G_Margin_Profit) "
Else
    sql += "((G_Labor_Selling_Price / " & Frm_Main.LBP_RATE_SELL & " * G_Weight_Gold * Qty + G_Labor_Selling_Fixed / " & Frm_Main.LBP_RATE_SELL & " * Qty) + " &
           "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END) * (" & Frm_Main.Gold_Selling_18K & ") + " &
           "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END) * (" & Frm_Main.Silver_925_Selling & "))  + " &
           "(((G_Labor_Selling_Price * G_Weight_Gold * Qty + G_Labor_Selling_Fixed * Qty) + " &
           "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END) * (" & Frm_Main.Gold_Selling_18K & ") + " &
           "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END) * (" & Frm_Main.Silver_925_Selling & ")) * 0.01 * G_Margin_Profit) "
End If

sql += "ELSE ((G_Labor_Selling_Price * G_Weight_Gold * Qty + G_Labor_Selling_Fixed * Qty) + " &
       "(CASE G_Stock_Type WHEN '18k' THEN G_Weight_Gold * Qty WHEN '8K' THEN G_Weight_Gold * Qty * 333 / 750 WHEN '10K' THEN G_Weight_Gold * Qty * 417 / 750 WHEN '16K' THEN G_Weight_Gold * Qty * 667 / 750 WHEN '17K' THEN G_Weight_Gold * Qty * 708 / 750 WHEN '9K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_9K_Value & "/750 WHEN '14K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_14K_Value & "/750 WHEN '21K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_21K_Value & "/750 WHEN '22K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_22K_Value & "/750 WHEN '24K' THEN G_Weight_Gold * Qty * " & Frm_Main.Stock_Type_24K_Value & "/750 ELSE 0 END) * (" & Frm_Main.Gold_Selling_18K & ") + " &
       "(CASE G_Stock_Type WHEN 'Silver' THEN G_Weight_Gold * Qty ELSE 0 END) * (" & Frm_Main.Silver_925_Selling & ")) * 0.01 * G_Margin_Profit) END " &
       ", (CASE G_Stock_Type WHEN 'Platinum' THEN G_Weight_Gold * Qty ELSE 0 END), Collection, model, External_Ref_Number, warehouse " & 'Equivalent Plat "From Inventory I Where delete_flag='0' and Inventory_Type in ('Purchase Order') and G_Item_Type = 'Piece'
