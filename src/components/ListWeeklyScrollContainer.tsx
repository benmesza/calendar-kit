import React, {
    forwardRef,
    useCallback,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from "react";
import { LayoutChangeEvent, Platform } from "react-native";
import { FlashList } from "@shopify/flash-list";

import { DayIndex } from "../types";
import {
  createWeeksInRange,
  dateStringToDate,
  endOfMonth,
  startOfMonth,
} from "../utils/date";
import { width } from "../utils/screen";

import { VIEWABILITY_CONFIG } from "./constants";
import { CalendarListViewProps } from "./types";
import { Week, WeekProps } from "./Week";

export interface ListWeeklyScrollContainerProps
  extends CalendarListViewProps,
    Omit<WeekProps, "weekDays" | "month" | "isLastWeekOfList"> {
  currentDate?: string;
  months: string[];
  showDayNames?: boolean;
  firstDayOfWeek?: DayIndex;
  MonthNameComponent?: React.ComponentType<{ month: Date; locale?: string }>;
}
const isWeb = Platform.select({ web: true, default: false });

export const ListWeeklyScrollContainer = forwardRef(
  (
    {
      months,
      firstDayOfWeek = 0,
      MonthNameComponent,
      locale,
      weekContainerStyle,
      currentDate,
      onScroll,
      showScrollIndicator = false,
      decelerationRate = "fast",
      onListEndReached,
      onEndReachedThreshold,
      showDayNames,
      calendarListContentContainerStyle,
      ...weekProps
    }: ListWeeklyScrollContainerProps,
    ref: any,
  ) => {
    const [scrollLayoutWidth, setScrollLayoutWidth] = useState(width);
    const listRef = useRef<any>(null);

    const data = useMemo(() => {
      const lastMonth = endOfMonth(dateStringToDate(months[months.length - 1]));
      const startMonth = dateStringToDate(months[0]);
      return createWeeksInRange(startMonth, lastMonth, firstDayOfWeek).map(
        (week) => ({
          month: startOfMonth(dateStringToDate(week[0])),
          week,
        }),
      );
    }, [months, firstDayOfWeek]);

    const initialDateRef = useRef(currentDate);
    const initialMonthIndex = useMemo(() => {
      if (initialDateRef.current) {
        const indexOfInitialMonth = data.findIndex(({ week }) =>
          week.includes(currentDate ?? initialDateRef.current as string),
        );
        return indexOfInitialMonth >= 0 ? indexOfInitialMonth : 0;
      }
      return 0;
    }, [data]);

    const webFallbackWeekContainerStyle: any = {
      scrollSnapAlign: "center",
      width: isWeb ? "100vw" : scrollLayoutWidth,
    };

    const renderItem = useCallback(
        ({ item: { month, week }, index }: any) => (
            <Week
                {...weekProps}
                month={month}
                weekDays={week}
                isLastWeekOfList={index === data.length - 1}
                weekContainerStyle={{
                    ...weekContainerStyle,
                    ...webFallbackWeekContainerStyle,
                }}
            />
          ),
        [data.length, weekProps, weekContainerStyle, webFallbackWeekContainerStyle],
    );

    const keyExtractor = useCallback(
        ({ month, week }: { month: Date; week: string[] }, index: number) =>
            `${month.toISOString()}-${week[0]}-${index}`,
        [],
    );

    const onScrollLayout = useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      setScrollLayoutWidth(layout.width);
    }, []);

    useImperativeHandle(ref, () => ({
      scrollToItem(dateString: string, animated: boolean = true) {
        const item = data.find(({ week }) => week.includes(dateString));
        if (item) {
          listRef.current?.scrollToItem({
            animated,
            item,
          });
        }
      },
    }));

    const onViewableItemsChanged = useCallback(
      ({ viewableItems }: any) => {
        const visibleWeeks = viewableItems
          //@ts-expect-error month is any
          .filter((week) => week.isViewable)
          //@ts-expect-error item is any
          .map(({ item }) => item);
        // fix issues with fast scroll on web
        if (visibleWeeks && visibleWeeks.length > 0) {
          onScroll?.(visibleWeeks);
        }
      },
      [onScroll],
    );

    return (
        <FlashList
            ref={listRef}
            onViewableItemsChanged={onViewableItemsChanged}
            onLayout={onScrollLayout}
            horizontal
            data={data}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            pagingEnabled
            snapToInterval={scrollLayoutWidth}
            initialScrollIndex={initialMonthIndex}
            onEndReachedThreshold={onEndReachedThreshold}
            onEndReached={onListEndReached}
            showsHorizontalScrollIndicator={showScrollIndicator}
            decelerationRate={decelerationRate}
            contentContainerStyle={calendarListContentContainerStyle}
            viewabilityConfig={VIEWABILITY_CONFIG}
            maintainVisibleContentPosition={{
                disabled: false,
                autoscrollToTopThreshold: 1
            }}
        />
    );
  },
);

ListWeeklyScrollContainer.displayName = "ListWeeklyScrollContainer";
