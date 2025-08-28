import React, { forwardRef, useCallback, useMemo, useRef } from "react";
import { Platform, View } from "react-native";
import { FlashList } from "@shopify/flash-list";

import { startOfMonthForDateString } from "../utils/date";
import { width } from "../utils/screen";

import { Calendar } from "./Calendar";
import { VIEWABILITY_CONFIG } from "./constants";
import {
  CalendarListProps,
  CalendarListViewProps,
  FullCalendarListViewProps,
} from "./types";

export const FullCalendarListView = forwardRef(
  (
    {
        CalendarSeparator,
      calendarVerticalGap = 32,
      minDate,
      currentDate,
      markedDates,
      pastMonthsCount = 0,
      futureMonthsCount = 12,
      horizontal,
      showDayNamesOnTop = false,
      showDayNames = true,
      WeekDayNameComponent,
      weekdaysShort,
      firstDayOfWeek,
      calendarContentContainerStyle,
      calendarSize,
      showScrollIndicator,
      onScroll,
      showMonthName = true,
      calendarListContentContainerStyle,
      decelerationRate = "fast",
      onEndReachedThreshold,
      onListEndReached,
      months,
      ...calendarProps
    }: CalendarListViewProps &
      CalendarListProps &
      FullCalendarListViewProps & {
        months: string[];
      },
    ref: any,
  ) => {
    const calendarWidth = calendarSize?.width ?? width;
    const isWeb = Platform.select({ web: true, default: false });
    const webFallbackContainerStyle: any = useMemo(
        () => ({
            scrollSnapAlign: horizontal ? "center" : "start",
            width: isWeb && calendarWidth === width ? "100vw" : calendarWidth,
        }),
        [isWeb, horizontal, calendarWidth],
    );
    const initialDateRef = useRef(currentDate);
    const initialMonthIndex = useMemo(() => {
      if (initialDateRef.current) {
        const indexOfInitialMonth = months.indexOf(
          startOfMonthForDateString(currentDate ?? initialDateRef.current),
        );
        return indexOfInitialMonth >= 0 ? indexOfInitialMonth : 0;
      }
      return 0;
    }, [months]);

    const renderSeparator = useCallback(
      () =>
        CalendarSeparator ? (
          <CalendarSeparator />
        ) : (
          <View style={{ height: calendarVerticalGap }} />
        ),
      [CalendarSeparator, calendarVerticalGap],
    );
    const onViewableItemsChanged = useCallback(
      ({ viewableItems }: any) => {
        const visibleMonths = viewableItems
          //@ts-expect-error month is any
          .filter((month) => month.isViewable)
          //@ts-expect-error item is any
          .map(({ item }) => item);
        // fix issues with fast scroll on web
        if (visibleMonths && visibleMonths.length > 0) {
          onScroll?.(visibleMonths);
        }
      },
      [onScroll],
    );

    const renderCalendar = useCallback(
        ({ item }: { item: string }) => (
            <Calendar
                {...calendarProps}
                showMonthName={showMonthName}
                showDayNames={showDayNames && !showDayNamesOnTop}
                firstDayOfWeek={firstDayOfWeek}
                weekdaysShort={weekdaysShort}
                minDate={minDate}
                markedDates={markedDates}
                date={item}
                WeekDayNameComponent={WeekDayNameComponent}
                contentContainerStyle={{
                    ...calendarContentContainerStyle,
                    ...webFallbackContainerStyle,
                }}
            />
          ),
        [
            calendarProps,
            showMonthName,
            showDayNames,
            showDayNamesOnTop,
            firstDayOfWeek,
            weekdaysShort,
            minDate,
            markedDates,
            WeekDayNameComponent,
            calendarContentContainerStyle,
            webFallbackContainerStyle,
        ],
    );
    const keyExtractor = useCallback((item: string) => item, []);

    return (
        <FlashList
            ref={ref}
            horizontal={horizontal}
            ItemSeparatorComponent={renderSeparator}
            renderItem={renderCalendar}
            keyExtractor={keyExtractor}
            data={months}
            pagingEnabled={horizontal}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={showScrollIndicator}
            onViewableItemsChanged={onViewableItemsChanged}
            initialScrollIndex={initialMonthIndex}
            contentContainerStyle={calendarListContentContainerStyle}
            decelerationRate={decelerationRate}
            onEndReached={onListEndReached}
            onEndReachedThreshold={onEndReachedThreshold}
            viewabilityConfig={VIEWABILITY_CONFIG}
            maintainVisibleContentPosition={{
                disabled: false,
                autoscrollToTopThreshold: 10
            }}
        />
    );
  },
);

FullCalendarListView.displayName = "FullCalendarListView";
