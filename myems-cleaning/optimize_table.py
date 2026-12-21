"""
MyEMS Cleaning Service - Historical Tables Optimization Module

This module handles the optimization of historical database tables after data cleaning.
It runs OPTIMIZE TABLE on the large historical value tables to reclaim unused disk space
and rebuild indexes after expired analog and digital values have been deleted.

The optimization process runs on a schedule (every 24 hours by default).
OPTIMIZE TABLE can take a long time on large tables, so it is scheduled less frequently
than the cleaning jobs.
"""

import time
import mysql.connector
import schedule
import config


# Historical tables that grow large and benefit from periodic optimization
# after expired analog and digital values are deleted
TABLES_TO_OPTIMIZE = (
    'tbl_analog_value',
    'tbl_digital_value',
    'tbl_energy_value',
)


def job(logger):
    """
    Execute the historical tables optimization job.

    This function connects to the historical database and runs OPTIMIZE TABLE
    on each configured historical value table.

    Args:
        logger: Logger instance for recording optimization activities and errors
    """
    cnx_historical = None
    cursor_historical = None

    # Establish connection to historical database
    try:
        cnx_historical = mysql.connector.connect(**config.myems_historical_db)
        cursor_historical = cnx_historical.cursor()
    except Exception as e:
        logger.error("Error in optimize table process " + str(e))
        # Clean up database connections in case of error
        if cursor_historical:
            cursor_historical.close()
        if cnx_historical:
            cnx_historical.close()
        return

    try:
        for table_name in TABLES_TO_OPTIMIZE:
            try:
                # OPTIMIZE TABLE returns a result set that must be consumed
                cursor_historical.execute(" OPTIMIZE TABLE " + table_name)
                cursor_historical.fetchall()
                logger.info("Optimized table: " + table_name)
            except Exception as e:
                logger.error("Error in optimize table " + table_name + " process " + str(e))
    finally:
        # Always clean up database connections
        if cursor_historical:
            cursor_historical.close()
        if cnx_historical:
            cnx_historical.close()


def process(logger):
    """
    Main process function for historical tables optimization.

    This function manages the scheduling and execution of table optimization.
    In debug mode, it runs the optimization job immediately once.
    In normal mode, it schedules the job to run every 24 hours.

    Args:
        logger: Logger instance for recording process activities and errors
    """
    if config.is_debug:
        # In debug mode, run the optimization job immediately once
        job(logger)
        return

    # Schedule the optimization job to run every 24 hours
    schedule.every(24).hours.do(job, logger)

    # Main loop to check and execute scheduled jobs
    while True:
        schedule.run_pending()
        time.sleep(60)  # Check every minute for pending scheduled jobs
